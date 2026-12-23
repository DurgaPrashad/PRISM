"""Temporal vision-transformer head: causal self-attention over per-frame ViT features."""
import math

import torch
import torch.nn as nn
import torch.nn.functional as F


class CausalBlock(nn.Module):
    """Pre-norm transformer block with causal, windowed attention and ALiBi distance bias."""

    def __init__(self, d, heads, window, drop):
        super().__init__()
        self.h, self.window = heads, window
        self.n1, self.n2 = nn.LayerNorm(d), nn.LayerNorm(d)
        self.qkv, self.out = nn.Linear(d, 3 * d), nn.Linear(d, d)
        self.ff = nn.Sequential(nn.Linear(d, 2 * d), nn.GELU(), nn.Dropout(drop), nn.Linear(2 * d, d))
        self.drop = nn.Dropout(drop)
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
        y = (self.drop(a) @ v).transpose(1, 2).reshape(B, T, D)
        x = x + self.drop(self.out(y))
        return x + self.drop(self.ff(self.n2(x)))


class PrismHead(nn.Module):
    """x: (B,T,768) -> step logits, next-step logits, activity logits, embedding z."""

    def __init__(self, n_steps, n_tasks, d_in=768, d=128, layers=2, heads=4, window=64, drop=0.3):
        super().__init__()
        self.cfg = dict(n_steps=n_steps, n_tasks=n_tasks, d_in=d_in, d=d, layers=layers,
                        heads=heads, window=window, drop=drop)
        self.inp = nn.Linear(d_in, d)
        self.idrop = nn.Dropout(drop)
        self.blocks = nn.ModuleList([CausalBlock(d, heads, window, drop) for _ in range(layers)])
        self.norm = nn.LayerNorm(d)
        self.step = nn.Linear(d, n_steps + 1)  # index 0 = background
        self.next = nn.Linear(d, n_steps + 1)  # index 0 = end of procedure
        self.task = nn.Linear(d, n_tasks)

    def forward(self, x):
        h = self.inp(self.idrop(x))
        for b in self.blocks:
            h = b(h)
        z = self.norm(h)
        return self.step(z), self.next(z), self.task(z), z


def loss_fn(out, y, nxt, task, tmse=0.15):
    s, n, a, _ = out
    ce = F.cross_entropy(s.flatten(0, 1), y.flatten(), label_smoothing=0.1)
    lp = F.log_softmax(s, -1)
    sm = (lp[:, 1:] - lp.detach()[:, :-1]).pow(2).clamp(max=16).mean()
    nx = F.cross_entropy(n.flatten(0, 1), nxt.flatten(), label_smoothing=0.1)
    ac = F.cross_entropy(a.flatten(0, 1), task[:, None].expand(-1, y.shape[1]).flatten())
    return ce + tmse * sm + 0.5 * nx + 0.2 * ac
