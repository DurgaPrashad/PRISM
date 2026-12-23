"""Training-length and regularisation choice on development videos only (never on test videos)."""
import sys

import numpy as np

sys.path.insert(0, "."); sys.path.insert(0, "scripts")
import run_experiments as X
from prism.data import Corpus
from prism.metrics import seg_metrics
import prism.model as M

C = Corpus("datasets", lambda k: np.load(f"{sys.argv[1]}/{k}.npy").astype(np.float32))
F, dev, _ = C.folds()
allx = np.concatenate([C.rec[k]["x"] for f in F for k in f]); mu, sd = allx.mean(0), allx.std(0) + 1e-6
base = M.PrismHead
V = [("no centring, no clock", dict(center=False, clock=False), 500), ("+ centring", dict(clock=False), 500), ("+ centring + clock", {}, 500), ("+ both, 1000 it", {}, 1000), ("+ both, d=64, drop .5", dict(d=64, drop=.5), 500), ("+ both, drop .6", dict(drop=.6), 800)]
for name, kw, it in V:
    X.PrismHead = lambda a, b, kw=kw: base(a, b, **kw)
    o = []
    for f in (0, 1):
        tr = [k for i in range(5) if i not in (f, (f + 1) % 5) for k in F[i]]; W = F[(f + 1) % 5] + dev
        R = X.infer(C, X.train(C, tr, mu, sd, it, f), mu, sd, W)
        G = [np.where(C.rec[k]["y"] > 0, C.rec[k]["y"] - C.offset[C.rec[k]["task"]] + 1, 0) for k in W]
        s = seg_metrics([R[k]["lp"].argmax(1) for k in W], G)
        o.append([s["acc"], np.mean([C.tasks[R[k]["task"].argmax()] == C.rec[k]["task"] for k in W]) * 100])
    print(name, np.mean(o, 0).round(1), flush=True)
