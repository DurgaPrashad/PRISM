"""Causal graph-constrained beam filter (CGBF).

A hypothesis is (current label, last step, set of started steps, score). At every
frame it either stays, or switches to background or to one of the K most likely
steps. Switching costs `kappa`; starting a step whose prerequisites are unmet costs
an extra `rho_o`; re-starting a finished step costs `rho_r`. The penalties are
finite, so strong visual evidence can still reveal a wrong order. Only past
frames are used.
"""
import math
from dataclasses import dataclass

import numpy as np


@dataclass
class DecodeCfg:
    kappa: float = 6.0
    rho_o: float = 4.0
    rho_r: float = 4.0
    beam: int = 32
    topk: int = 5
    use_graph: bool = True


def cgbf(logp, graph, cfg=DecodeCfg(), repeatable=()):
    """logp: (T, 1+S) log-probabilities, column 0 = background, column i = graph.steps[i-1].

    Returns online labels (what was known at time t) and the final best path.
    """
    T, C = logp.shape
    S = C - 1
    pred = [0] * C
    for i, s in enumerate(graph.steps):
        for p in graph.pred[s]:
            pred[i + 1] |= 1 << (graph.index[p] + 1)
    rep = {graph.index[s] + 1 for s in repeatable if s in graph.index}
    hyp = {(0, 0, 0): (0.0, None)}  # key: (label, last, done mask) -> (score, history link)
    online = np.zeros(T, int)
    L = logp.tolist()
    for t in range(T):
        e = L[t]
        cand = sorted(range(1, C), key=lambda c: -e[c])[: cfg.topk]
        new = {}

        def push(key, sc, link):
            o = new.get(key)
            if o is None or sc > o[0]:
                new[key] = (sc, link)

        for (c, last, done), (sc, link) in hyp.items():
            push((c, last, done), sc + e[c], link)
            if c != 0:
                push((0, last, done), sc + e[0] - cfg.kappa, (t, 0, link))
            for j in cand:
                if j == c:
                    continue
                pen = cfg.kappa
                if cfg.use_graph and j != last:
                    if pred[j] & ~done:
                        pen += cfg.rho_o
                    if (done >> j) & 1 and j not in rep:
                        pen += cfg.rho_r
                push((j, j, done | (1 << j)), sc + e[j] - pen, (t, j, link))
        hyp = dict(sorted(new.items(), key=lambda kv: -kv[1][0])[: cfg.beam])
        online[t] = next(iter(hyp))[0]
    link = next(iter(hyp.values()))[1]
    final, end = np.zeros(T, int), T
    while link is not None:
        t, c, link = link
        final[t:end] = c
        end = t
    return online, final


def segments(lab, min_len=1):
    """[(label, start, end)) for non-background runs of at least min_len frames."""
    out, i = [], 0
    while i < len(lab):
        j = i
        while j < len(lab) and lab[j] == lab[i]:
            j += 1
        if lab[i] != 0 and j - i >= min_len:
            out.append((int(lab[i]), i, j))
        i = j
    return out


def log_softmax(x):
    x = x - x.max(-1, keepdims=True)
    return x - np.log(np.exp(x).sum(-1, keepdims=True))
