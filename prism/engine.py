"""Vision Transformer pipeline: video -> ViT embeddings -> causal temporal transformer -> task-graph error detector.

Stage 1  prism.backbones   ViT backbone, one 768-d embedding every 2 s
Stage 2  prism.model       causal temporal transformer: activity, step, next step, embedding z
Stage 3  prism.decode      task-graph-constrained beam filter: executed step sequence
Stage 4  prism.errors      omitted, out-of-order, repeated and wrong-action errors with reasons
"""
import json
import re
import time
from pathlib import Path

import numpy as np

from .backbones import DEFAULT, ROOT, SIZE, ModelUnavailable, build_backbone, clip_indices  # noqa: F401
from .decode import DecodeCfg, cgbf, log_softmax, segments
from .errors import ecdf, proto_distance

DT = 2.0
ERROR_TYPES = ("Out of order", "Repeated step", "Wrong action", "Omitted step")


def clean(s):
    m = re.match(r"^\s*[A-Za-z]+\s*-\s*(.+)$", s, re.S)
    t = (m.group(1) if m else s).strip()
    return t[:1].upper() + t[1:]


def _short(s, n=70):
    return s if len(s) <= n else s[: n - 1].rstrip() + "…"


class _Graph:
    """Zero-based view of one recipe graph as stored in model.json."""

    def __init__(self, g):
        self.task, self.offset, self.names = g["task"], g["offset"], [clean(d) for d in g["desc"]]
        self.steps = list(range(len(g["steps"])))
        self.pred = {i: set(p) for i, p in enumerate(g["pred"])}
        self.index = {i: i for i in self.steps}
        self.repeatable = set(g["repeatable"])


class Engine:
    """The complete PRISM pipeline. The backbone is always a Vision Transformer."""

    def __init__(self, art=None, backbone=DEFAULT, threads=None, **backbone_kw):
        import onnxruntime as ort
        art = Path(art or ROOT / "models")
        self.backbone = build_backbone(backbone, threads=threads, **backbone_kw)
        if not self.backbone.has_head and art == ROOT / "models":
            raise ValueError(f"models/ holds a temporal head for {DEFAULT} only. Train one for '{backbone}' and pass its folder.")
        self.info = json.loads((art / "model.json").read_text())
        o = ort.SessionOptions()
        if threads:
            o.intra_op_num_threads = threads
        self.head = ort.InferenceSession(str(art / "prism_head.onnx"), o)
        self.graphs = {g["task"]: _Graph(g) for g in self.info["graphs"]}

    def load_encoder(self):
        self.backbone.load()

    @staticmethod
    def frames(path, clip_len=1, max_seconds=1800):
        """Yield (clip_len, 224, 224, 3) RGB uint8 every DT seconds, using current and past frames only."""
        import cv2
        c = cv2.VideoCapture(str(path))
        fps = c.get(cv2.CAP_PROP_FPS)
        if not c.isOpened() or not fps or fps != fps:
            raise ValueError("The file could not be decoded as a video")
        i, k, buf = 0, 0, {}
        want = clip_indices(0, clip_len, fps, DT)
        need = set(want) | set(clip_indices(DT, clip_len, fps, DT))
        while i / fps <= max_seconds and c.grab():
            if i in need:
                ok, f = c.retrieve()
                if ok:
                    buf[i] = cv2.cvtColor(cv2.resize(f, (SIZE, SIZE), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)
            if i == want[-1] and want[-1] in buf:
                yield np.stack([buf.get(j, buf[want[-1]]) for j in want])
                k += 1
                want = clip_indices(k * DT, clip_len, fps, DT)
                need = set(want) | set(clip_indices((k + 1) * DT, clip_len, fps, DT))
                buf = {j: v for j, v in buf.items() if j in need}
            i += 1
        c.release()

    def encode(self, batch):
        """Stage 1: list of clips -> ViT embeddings (B, 768) and patch tokens."""
        return self.backbone.encode(np.stack(batch))

    def extract(self, path, batch=8, progress=None):
        """Stage 1 for a whole video: (T, 768) ViT embeddings on the 2 s grid."""
        F, B, n = [], [], 0
        self.load_encoder()
        for f in self.frames(path, self.backbone.clip_len):
            B.append(f)
            if len(B) == batch:
                F.append(self.encode(B)[0]); n += len(B); B = []
                if progress:
                    progress(n)
        if B:
            F.append(self.encode(B)[0])
        if not F:
            raise ValueError("The video has no readable frames")
        return np.concatenate(F)

    def analyse_features(self, X, task, source="api"):
        """Stages 2 to 4. X: (T,768) ViT embeddings on the DT grid."""
        g, inf = self.graphs[task], self.info
        step, nxt, z, act = self.head.run(["step", "next", "z", "task"], {"x": X[None].astype(np.float32)})
        col = np.r_[0, g.offset + np.arange(len(g.steps))]
        lp, nx, z = log_softmax(step[0][:, col].astype(float)), log_softmax(nxt[0][:, col].astype(float)), z[0]
        d = inf["decode"]
        online, final = cgbf(lp, g, DecodeCfg(d["kappa"], d["rho_o"], d["rho_r"], d["beam"], d["topk"]), g.repeatable)
        succ = {s: {c for c in g.steps if s in g.pred[c]} for s in g.steps}
        done, segs = set(), []
        for c, a, b in segments(final, 3):
            i = c - 1
            unmet = sorted(g.pred[i] - done)
            late, rep = i not in done and bool(succ[i] & done), i in done and i not in g.repeatable
            done.add(i)
            q = nx[max(a - 1, 0)]
            e = int(q[1:].argmax()) + 1
            P = inf["protos"].get(str(g.offset + i))
            pd = proto_distance(z[a:b], {0: np.array(P)}, 0) if P else None
            t = {"sequence": float(ecdf(inf["calSeq"], -q[c])), "prototype": 0.5 if pd is None else float(ecdf(inf["calProto"], pd)),
                 "transition": float(bool(unmet) or late or rep)}
            sc = float(np.dot(inf["lambda"], [t["sequence"], t["prototype"], t["transition"]]))
            s = {"label": c, "start": a, "end": b, "name": g.names[i], "confidence": float(np.exp(lp[a:b, c]).mean()),
                 "expected": g.names[e - 1], "expectedLabel": e, "terms": t, "score": sc, "alarm": sc >= inf["tau"] or t["transition"] == 1,
                 "unmet": [g.names[p] for p in unmet], "late": late, "repeat": rep}
            s["category"], s["explanation"] = explain(s)
            segs.append(s)
        p = np.exp(log_softmax(act[0].astype(float))).mean(0)
        return {"task": task, "dt": DT, "frames": len(X), "online": online.tolist(), "final": final.tolist(),
                "conf": np.exp(lp[np.arange(len(X)), final]).round(4).tolist(), "segments": segs,
                "missing": [n for i, n in enumerate(g.names) if i not in done],
                "activity": sorted(({"task": q["task"], "p": float(v)} for q, v in zip(inf["graphs"], p)), key=lambda r: -r["p"]),
                "next": sorted(({"name": n, "p": float(np.exp(nx[-1, i + 1]))} for i, n in enumerate(g.names)), key=lambda r: -r["p"])[:3],
                "tau": inf["tau"], "source": source}

    def analyse_video(self, path, task=None, batch=8, progress=None):
        t0 = time.time()
        X = self.extract(path, batch, progress)
        ms = 1000 * (time.time() - t0) / len(X)
        if task is None:  # recognise the activity first
            task = self.analyse_features(X, next(iter(self.graphs)))["activity"][0]["task"]
        return {**self.analyse_features(X, task), "msPerFrame": ms, "backbone": self.backbone.name}


def explain(s):
    why, cat, t = [], "Acceptable", s["terms"]
    if s["unmet"]:
        cat = "Out of order"; why.append(f'it needs "{_short(s["unmet"][0])}" first, and that step was not seen before this moment')
    elif s["late"]:
        cat = "Out of order"; why.append("a later step that depends on it had already been carried out")
    elif s["repeat"]:
        cat = "Repeated step"; why.append("it was already completed, and normal executions of this recipe do it once")
    pp, sp = int(t["prototype"] * 100 + 0.5), int(t["sequence"] * 100 + 0.5)
    if s["alarm"] and cat == "Acceptable":
        cat = "Wrong action"
    if t["prototype"] >= 0.9:
        why.append(f"its appearance is further from the learned normal execution than {pp}% of normal steps")
    if t["sequence"] >= 0.9 and s["expectedLabel"] != s["label"]:
        why.append(f'the model expected "{_short(s["expected"])}" at this point')
    if not s["alarm"] and cat == "Acceptable":
        return cat, f"Consistent with normal executions: appearance deviation is at the {pp}th percentile and next-step surprise at the {sp}th percentile of normal steps."
    if not why:
        why.append(f'the combined score {s["score"]:.2f} passed the calibrated limit')
    return cat, f'"{_short(s["name"])}" was flagged because {"; and ".join(why)}.'
