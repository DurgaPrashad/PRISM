"""Segmentation and detection metrics (own implementation of the standard definitions)."""
import numpy as np


def runs(y):
    c = np.flatnonzero(np.diff(y)) + 1
    b = np.r_[0, c, len(y)]
    return [(int(y[a]), a, e) for a, e in zip(b[:-1], b[1:])]


def edit_score(p, g):
    p, g = [r[0] for r in runs(p) if r[0]], [r[0] for r in runs(g) if r[0]]
    D = np.zeros((len(p) + 1, len(g) + 1))
    D[:, 0], D[0] = np.arange(len(p) + 1), np.arange(len(g) + 1)
    for i in range(1, len(p) + 1):
        for j in range(1, len(g) + 1):
            D[i, j] = min(D[i - 1, j] + 1, D[i, j - 1] + 1, D[i - 1, j - 1] + (p[i - 1] != g[j - 1]))
    return 100 * (1 - D[-1, -1] / max(len(p), len(g), 1))


def f1_counts(p, g, thr=0.5):
    P, G = [r for r in runs(p) if r[0]], [r for r in runs(g) if r[0]]
    used, tp = set(), 0
    for c, a, b in P:
        best, bi = 0, -1
        for i, (cg, x, y) in enumerate(G):
            if cg == c and i not in used:
                inter = max(0, min(b, y) - max(a, x))
                iou = inter / (max(b, y) - min(a, x)) if inter else 0
                if iou > best:
                    best, bi = iou, i
        if best >= thr:
            tp += 1
            used.add(bi)
    return tp, len(P) - tp, len(G) - tp


def prf(tp, fp, fn):
    p, r = tp / max(tp + fp, 1), tp / max(tp + fn, 1)
    return p, r, 2 * p * r / max(p + r, 1e-9)


def seg_metrics(Ps, Gs):
    acc = 100 * sum((p == g).sum() for p, g in zip(Ps, Gs)) / sum(len(g) for g in Gs)
    ed = float(np.mean([edit_score(p, g) for p, g in zip(Ps, Gs)]))
    c = np.sum([f1_counts(p, g) for p, g in zip(Ps, Gs)], 0)
    return {"acc": acc, "edit": ed, "f1_50": 100 * prf(*c)[2]}


def auroc(y, s):
    y, s = np.asarray(y, bool), np.asarray(s, float)
    o = np.argsort(s, kind="mergesort")
    r = np.empty(len(s))
    ss = s[o]
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and ss[j] == ss[i]:
            j += 1
        r[o[i:j]] = (i + j + 1) / 2
        i = j
    n1, n0 = y.sum(), (~y).sum()
    return float((r[y].sum() - n1 * (n1 + 1) / 2) / (n1 * n0)) if n1 and n0 else float("nan")


def auprc(y, s):
    """Average precision with tied scores handled as one group."""
    y, s = np.asarray(y, bool), np.asarray(s, float)
    ap, tp, n = 0.0, 0, 0
    for v in np.unique(s)[::-1]:
        m = s == v
        k = int(y[m].sum())
        tp += k
        n += int(m.sum())
        ap += k / max(y.sum(), 1) * tp / n
    return float(ap)
