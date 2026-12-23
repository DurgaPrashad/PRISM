"""Module E in isolation: symbolic validation of ground-truth step sequences, all 24 recipes / 384 recordings."""
import json
import sys

sys.path.insert(0, ".")
from prism.errors import symbolic
from prism.graph import load_graphs
from prism.metrics import prf

G = load_graphs()
A = json.load(open("datasets/cc4d_steps.json"))
E = {r["recording_id"]: r for r in json.load(open("datasets/cc4d_errors.json"))}
rep = {t: set() for t in G}
seqs = {}
for k, r in A.items():
    q = [s for s in sorted(r["steps"], key=lambda s: s["start_time"]) if s["start_time"] >= 0]
    seqs[k] = q
    if not any(s["has_errors"] for s in r["steps"]):
        ids = [s["step_id"] for s in q]
        rep[r["activity_name"]] |= {s for s in ids if ids.count(s) > 1}
c = {m: [0, 0, 0] for m in ("prerequisite only", "prerequisite + late", "full (with repeats)")}
om, normal = [0, 0, 0], {m: [0, 0] for m in c}
rec = {m: [0, 0, 0] for m in c}
for k, q in seqs.items():
    t = A[k]["activity_name"]
    tags = {(s["step_id"], s["start_time"]): {e["tag"] for e in s.get("errors", [])} for s in E[k]["step_annotations"]}
    out, miss = symbolic(G[t], [s["step_id"] for s in q], rep[t])
    ok = not any(s["has_errors"] for s in A[k]["steps"])
    anyp, anyy = {m: False for m in c}, False
    for s, x in zip(q, out):
        y = "Order Error" in tags.get((s["step_id"], s["start_time"]), ())
        P = {"prerequisite only": bool(x["unmet"]), "prerequisite + late": bool(x["unmet"]) or x["late"], "full (with repeats)": bool(x["flag"])}
        anyy |= y
        for m, p in P.items():
            c[m][0] += p and y; c[m][1] += p and not y; c[m][2] += y and not p
            anyp[m] |= p
            if ok:
                normal[m][0] += p; normal[m][1] += 1
    for m in c:
        rec[m][0] += anyp[m] and anyy; rec[m][1] += anyp[m] and not anyy; rec[m][2] += anyy and not anyp[m]
    gm = {s["step_id"] for s in E[k]["step_annotations"] if any(e["tag"] == "Missing Step" for e in s.get("errors", []))}
    om[0] += len(gm & set(miss)); om[1] += len(set(miss) - gm); om[2] += len(gm - set(miss))
res = {"recordings": len(A), "events": sum(map(len, seqs.values())),
       "order_step": {m: prf(*v) for m, v in c.items()}, "order_recording": {m: prf(*v) for m, v in rec.items()},
       "false_alarm_normal": {m: v[0] / v[1] for m, v in normal.items()}, "omission": prf(*om), "omission_counts": om}
print(json.dumps(res, indent=1))
import os
os.makedirs("results", exist_ok=True)
json.dump(res, open("results/symbolic24.json", "w"), indent=1)
