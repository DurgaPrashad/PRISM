"""Stored outputs for example TEST recordings, with the human annotation beside them.

python scripts/make_samples.py FEATS OUT_DIR ID [ID ...]      without ids: list all test recordings with their frame accuracy
"""
import json
import sys

import numpy as np

sys.path.insert(0, ".")
from prism.data import Corpus
from prism.engine import Engine, clean

C = Corpus("datasets", lambda k: np.load(f"{sys.argv[1]}/{k}.npy").astype(np.float32))
e = Engine(sys.argv[2])
_, _, test = C.folds()
for k in (sys.argv[3:] or test):
    v = C.rec[k]; g = C.graphs[v["task"]]; off = C.offset[v["task"]] - 1
    r = e.analyse_features(v["x"], v["task"], "stored")
    y = np.where(v["y"] > 0, v["y"] - off, 0)
    acc = float((np.array(r["final"]) == y).mean())
    if len(sys.argv) > 3:
        r["truth"] = [{"name": clean(g.desc[g.steps[c - off - 1]]), "start": a, "end": b, "errors": sorted(t.replace(" Error", "") for t in tg if t != "Missing Step")} for c, a, b, tg in v["seg"]]
        r["truthMissing"] = [clean(g.desc[s]) for s in g.steps if s not in {g.steps[c - off - 1] for c, *_ in v["seg"]}]
        r["accuracy"] = acc
        r["online"] = []; r["conf"] = [round(c, 3) for c in r["conf"]]
        json.dump(r, open(f"{sys.argv[2]}/sample_{k}.json", "w"), separators=(",", ":"))
    print(k, v["task"], f"{len(y) * 2 / 60:.1f} min acc {acc:.2f} segs {len(r['segments'])} flagged {[(s['category'][:3], round(s['score'], 2)) for s in r['segments'] if s['category'] != 'Acceptable']} true {sum(bool(q[3]) for q in v['seg'])}/{len(v['seg'])} act {r['activity'][0]['task'] == v['task']}", flush=True)
