"""Temporal vision-transformer head: causal self-attention over per-frame ViT features."""
import math

import torch
import torch.nn as nn
import torch.nn.functional as F


class ChannelDrop(nn.Module):
    """Dropout with one mask per sequence: removes whole channels, so no single cue can be memorised."""

    def __init__(self, p):
        super().__init__()
        self.p = p

    def forward(self, x):
        if not self.training or self.p == 0:
            return x
        return x * (torch.rand(x.shape[0], 1, x.shape[2], device=x.device) >= self.p) / (1 - self.p)


class CausalBlock(nn.Module):
    """Pre-norm transformer block with causal, windowed attention and ALiBi distance bias."""

    def __init__(self, d, heads, window, drop):
        super().__init__()
        self.h, self.window = heads, window
        self.n1, self.n2 = nn.LayerNorm(d), nn.LayerNorm(d)
        self.qkv, self.out = nn.Linear(d, 3 * d), nn.Linear(d, d)
        self.ff = nn.Sequential(nn.Linear(d, 2 * d), nn.GELU(), ChannelDrop(drop), nn.Linear(2 * d, d))
        self.drop = ChannelDrop(drop)
        slopes = [2 ** (-2 * (i + 1)) for i in range(heads)]
        self.register_buffer("slopes", torch.tensor(slopes).view(1, heads, 1, 1))

    def forward(self, x):
        B, T, D = x.shape
        q, k, v = self.qkv(self.n1(x)).view(B, T, 3, self.h, D // self.h).permute(2, 0, 3, 1, 4).unbind(0)
        p = torch.arange(T, device=x.device)
        dist = (p[:, None] - p[None, :]).to(x.dtype)
        bias = -self.slopes * dist
        blocked = (dist < 0) | (dist >= self.window)
        a = q @ k.transpose(-2, -1) / math.sqrt(D // self.h) + bias
        a = a.masked_fill(blocked, -1e4).softmax(-1)
        y = (a @ v).transpose(1, 2).reshape(B, T, D)
        x = x + self.drop(self.out(y))
        return x + self.drop(self.ff(self.n2(x)))


class PrismHead(nn.Module):
    """x: (B,T,768) standardised features -> step logits, next-step logits, activity logits, embedding z.

    Input features are shown twice: as they are, and centred by the running mean of the past
    (causal centring removes the kitchen, which otherwise dominates the features). Two
    elapsed-time channels are appended.
    """

    PRIOR = 15.0  # pseudo-count that keeps the running mean stable during the first frames

    def __init__(self, n_steps, n_tasks, d_in=768, d=128, layers=2, heads=4, window=64, drop=0.4, center=True, clock=True):
        super().__init__()
        self.cfg = dict(n_steps=n_steps, n_tasks=n_tasks, d_in=d_in, d=d, layers=layers,
                        heads=heads, window=window, drop=drop, center=center, clock=clock)
        self.inp = nn.Linear(d_in, d)
        self.inp_c = nn.Linear(d_in, d) if center else None
        self.time = nn.Linear(2, d) if clock else None
        self.idrop = ChannelDrop(drop)
        self.blocks = nn.ModuleList([CausalBlock(d, heads, window, drop) for _ in range(layers)])
        self.norm = nn.LayerNorm(d)
        self.step = nn.Linear(d, n_steps + 1)  # index 0 = background
        self.next = nn.Linear(d, n_steps + 1)  # index 0 = end of procedure
        self.task = nn.Linear(d, n_tasks)

    @classmethod
    def prepare(cls, x):
        """Causal statistics of a whole video, computed before any training crop."""
        t = torch.arange(1, x.shape[1] + 1, device=x.device, dtype=x.dtype).view(1, -1, 1)
        m = torch.cumsum(x, 1) / (t + cls.PRIOR)
        return x - m, torch.cat([t / 200, torch.log(t) / 5], -1).expand(x.shape[0], -1, -1)

    def core(self, x, xc, t):
        h = self.inp(self.idrop(x))
        if self.inp_c is not None:
            h = h + self.inp_c(self.idrop(xc))
        if self.time is not None:
            h = h + self.time(t)
        for b in self.blocks:
            h = b(h)
        z = self.norm(h)
        return self.step(z), self.next(z), self.task(z), z

    def forward(self, x):
        return self.core(x, *self.prepare(x))


def loss_fn(out, y, nxt, task, mask, tmse=0.15):
    """mask: (B, 1+S) True for background and the steps of the video's own recipe."""
    s, n, a, _ = out
    s, n = (v.masked_fill(~mask[:, None], -30.0) for v in (s, n))

    def ce(l, t):  # label smoothing only over the recipe's own classes
        lp = F.log_softmax(l, -1)
        k = mask.sum(-1).view(-1, 1)
        return -(0.9 * lp.gather(-1, t[..., None])[..., 0] + 0.1 * (lp * mask[:, None]).sum(-1) / k).mean()

    lp = F.log_softmax(s, -1) * mask[:, None]
    sm = (lp[:, 1:] - lp.detach()[:, :-1]).pow(2).clamp(max=16).sum(-1).div(mask.sum(-1).view(-1, 1)).mean()
    ac = F.cross_entropy(a.flatten(0, 1), task[:, None].expand(-1, y.shape[1]).flatten())
    return ce(s, y) + tmse * sm + 0.5 * ce(n, nxt) + 0.2 * ac
