"""Omitted steps, fully automatic. A step that is absent from the decoded sequence is reported as omitted only if its
best probability in the whole video is below a limit calibrated on correct videos. Otherwise it is "not confirmed".

python scripts/omission_benchmark.py FEATS NAME [ITERS]     needs results/NAME.json for the decoder settings of each fold
"""
import json
import sys

import numpy as np

sys.path.insert(0, "."); sys.path.insert(0, "scripts")
from run_experiments import gtsegs, infer, train
from prism.data import Corpus
from prism.decode import DecodeCfg, cgbf, segments
from prism.errors import step_peaks
from prism.metrics import prf

C = Corpus("datasets", lambda k: np.load(f"{sys.argv[1]}/{k}.npy").astype(np.float32))
res = json.load(open(f"results/{sys.argv[2]}.json"))
F, dev, test = C.folds()
allx = np.concatenate([C.rec[k]["x"] for f in F for k in f]); mu, sd = allx.mean(0), allx.std(0) + 1e-6
Q = (0.05, 0.1, 0.2, 0.3)
out = {"decoded only": [], **{str(q): [] for q in Q}, "limit": {str(q): [] for q in Q}, "prevalence": []}
for f, fr in enumerate(res["folds"]):
    cal = F[(f + 1) % 5]; tr = [k for i in range(5) if i not in (f, (f + 1) % 5) for k in F[i]]; ev = F[f] + test
    rep = {t: set() for t in C.tasks}
    for k in tr:
        q = [C.graphs[C.rec[k]["task"]].steps[c - 1] for c, _, _ in gtsegs(C, k)]
        rep[C.rec[k]["task"]] |= {s for s in q if q.count(s) > 1}
    R = infer(C, train(C, tr, mu, sd, int(sys.argv[3]) if len(sys.argv) > 3 else 500, f), mu, sd, cal + ev)
    pk = {k: step_peaks(R[k]["lp"]) for k in cal + ev}
    have = {k: {c for c, _, _ in gtsegs(C, k)} for k in cal + ev}
    base = np.concatenate([[pk[k][c] for c in have[k]] for k in cal])
    lim = {q: float(np.quantile(base, q)) for q in Q}
    n = {m: np.zeros(3, int) for m in ("decoded only", *Q)}; tot = 0
    for k in ev:
        S = set(range(1, R[k]["lp"].shape[1])); gt = S - have[k]; tot += len(S)
        dec = {c for c, _, _ in segments(cgbf(R[k]["lp"], C.graphs[C.rec[k]["task"]], DecodeCfg(fr["kappa"], fr["rho"], fr["rho"]), rep[C.rec[k]["task"]])[1], 3)}
        for m in n:
            p = (S - dec) if m == "decoded only" else {c for c in S - dec if pk[k][c] < lim[m]}
            n[m] += [len(p & gt), len(p - gt), len(gt - p)]
    for m, v in n.items():
        out[str(m)].append(prf(*v))
    for q in Q:
        out["limit"][str(q)].append(lim[q])
    out["prevalence"].append((n["decoded only"][0] + n["decoded only"][2]) / tot)
    print(f, {str(m): np.round(prf(*v), 3).tolist() for m, v in n.items()}, flush=True)
json.dump(out, open(f"results/omission_{sys.argv[2]}.json", "w"))
print("OMISSION", json.dumps({m: np.round(np.mean(v, 0), 4).tolist() for m, v in out.items() if m != "limit"}), json.dumps({q: round(v[0], 5) for q, v in out["limit"].items()}))
