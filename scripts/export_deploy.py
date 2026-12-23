"""Export a trained fold to the artefacts shared by the backend and the website.

python scripts/export_deploy.py results/dinov2_fold0.pt FEATS_DIR OUT_DIR
writes prism_head.onnx (int8), model.json
"""
import json
import sys

import numpy as np
import torch

sys.path.insert(0, ".")
from prism.data import Corpus
from prism.model import PrismHead

ck = torch.load(sys.argv[1], weights_only=False)
C = Corpus("datasets", lambda k: np.load(f"{sys.argv[2]}/{k}.npy").astype(np.float32))
out = sys.argv[3]
m = PrismHead(**ck["cfg"]); m.load_state_dict(ck["sd"]); m.eval()


class Wrap(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.m = m
        self.register_buffer("mu", torch.tensor(ck["mu"]).float()); self.register_buffer("sd", torch.tensor(ck["sdv"]).float())

    def forward(self, x):
        s, n, a, z = self.m((x - self.mu) / self.sd)
        return s, n, z, a


x = torch.randn(1, 40, 768)
torch.onnx.export(Wrap().eval(), x, f"{out}/head_fp.onnx", input_names=["x"], output_names=["step", "next", "z", "task"],
                  dynamic_axes={n: {1: "t"} for n in ("x", "step", "next", "z", "task")}, opset_version=17, dynamo=False)
import onnxruntime as ort
from onnxruntime.quantization import QuantType, quantize_dynamic

quantize_dynamic(f"{out}/head_fp.onnx", f"{out}/prism_head.onnx", weight_type=QuantType.QInt8, per_channel=True, op_types_to_quantize=["MatMul", "Gemm"])
F, dev, test = C.folds()
tr = [k for f in F[2:] for k in f]
a, b = (ort.InferenceSession(f"{out}/{n}.onnx") for n in ("head_fp", "prism_head"))
agree = np.mean([(a.run(["step"], {"x": C.rec[k]["x"][None]})[0].argmax(-1) == b.run(["step"], {"x": C.rec[k]["x"][None]})[0].argmax(-1)).mean() for k in test])
print("int8 vs float frame agreement on test videos", agree)
X = np.concatenate([(C.rec[k]["x"][:, 384:] - ck["mu"][384:]) / ck["sdv"][384:] for k in tr]); Y = np.concatenate([C.rec[k]["y"] for k in tr])
rnd = lambda v, n=3: np.round(np.asarray(v, float), n).tolist()
import hashlib

info = {"head": hashlib.sha256(open(f"{out}/prism_head.onnx", "rb").read()).hexdigest()[:12], "graphs": [], "protos": {str(c): rnd(p) for c, p in ck["protos"].items()},
        "dirs": {str(c): rnd(X[Y == c].mean(0) - X.mean(0), 2) for c in range(1, len(C.classes) + 1) if (Y == c).any()},
        "patchMu": rnd(ck["mu"][384:]), "patchSd": rnd(ck["sdv"][384:]), "lambda": rnd(ck["lam"]), "calSeq": rnd(np.sort(ck["cal"][:, 0]), 4),
        "calProto": rnd(np.sort(ck["cal"][:, 1]), 5), "tau": round(ck["tau"], 4), "alpha": 0.2,
        "decode": {k: ck["dec"][k] for k in ("kappa", "rho_o", "rho_r", "beam", "topk")}}
for t in C.tasks:
    g = C.graphs[t]
    info["graphs"].append({"task": t, "steps": g.steps, "desc": [g.desc[s] for s in g.steps], "pred": [sorted(g.index[p] for p in g.pred[s]) for s in g.steps],
                           "repeatable": [g.index[s] for s in ck["rep"][t]], "offset": C.offset[t]})
json.dump(info, open(f"{out}/model.json", "w"), separators=(",", ":"))
