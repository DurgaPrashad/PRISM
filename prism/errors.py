"""Calibrated procedural error scoring.

A(k) = l1 * F1(SequenceError) + l2 * F2(PrototypeDistance) + l3 * TransitionViolation

F1 and F2 are empirical CDFs of the raw terms on held-out *normal* videos, so every
term lies in [0,1]. The alarm threshold is a split-conformal quantile of A on the
same normal segments and therefore controls the false-alarm rate on normal steps.
"""
import numpy as np


def ecdf(cal, x):
    cal = np.sort(np.asarray(cal, float))
    return np.searchsorted(cal, np.asarray(x, float), side="right") / (len(cal) + 1)


def kmeans(X, k, seed=0, it=25):
    r = np.random.default_rng(seed)
    C = X[r.choice(len(X), min(k, len(X)), replace=False)]
    for _ in range(it):
        a = (X @ C.T).argmax(1)
        C = np.stack([X[a == i].mean(0) if (a == i).any() else C[i] for i in range(len(C))])
        C /= np.linalg.norm(C, axis=1, keepdims=True) + 1e-8
    return C


def l2(x):
    return x / (np.linalg.norm(x, axis=-1, keepdims=True) + 1e-8)


def fit_prototypes(Z, Y, n_steps, k=2):
    """Z: list of (T,d) embeddings, Y: list of labels. One L2-normalised k-means per step."""
    Z, Y = l2(np.concatenate(Z)), np.concatenate(Y)
    return {s: kmeans(Z[Y == s], k) for s in range(1, n_steps + 1) if (Y == s).sum() >= k}


def proto_distance(z, protos, s):
    """Mean of the worst half of frame distances: short slips are not averaged away."""
    if s not in protos:
        return np.nan
    d = np.sort(1 - (l2(z) @ protos[s].T).max(1))
    return float(d[len(d) // 2:].mean())


def conformal_threshold(scores, alpha):
    s = np.sort(np.asarray(scores, float))
    n = len(s)
    k = int(np.ceil((n + 1) * (1 - alpha)))
    return float(s[min(k, n) - 1]) if k <= n else float("inf")


def symbolic(graph, seq, repeatable=()):
    """Per-event violation flags for a sequence of graph step ids (causal)."""
    done, out = set(), []
    succ = {s: {c for c in graph.steps if s in graph.pred[c]} for s in graph.steps}
    for s in seq:
        unmet = graph.pred[s] - done
        late = bool(succ[s] & done) and s not in done
        rep = s in done and s not in repeatable
        out.append({"unmet": sorted(unmet), "late": late, "repeat": rep,
                    "flag": float(bool(unmet) or late or rep)})
        done.add(s)
    return out, [s for s in graph.steps if s not in done]


def step_peaks(lp, w=3):
    """Best probability of every column anywhere in the video, averaged over w frames. lp: (T, 1+S) log-probabilities."""
    p = np.exp(lp)
    if len(p) >= w:
        c = np.cumsum(np.r_[np.zeros((1, p.shape[1])), p], 0)
        p = (c[w:] - c[:-w]) / w
    return p.max(0)
