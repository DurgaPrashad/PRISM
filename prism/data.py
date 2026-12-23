"""CaptainCook4D subset: labels on a 2 s grid, folds, targets."""
import json
from pathlib import Path

import numpy as np

from .graph import load_graphs

TASKS = ["Microwave Egg Sandwich", "Breakfast Burritos", "Cucumber Raita", "Ramen", "Spiced Hot Chocolate"]
DT = 2.0
EXEC = {"Preparation Error", "Measurement Error", "Technique Error", "Timing Error", "Temperature Error"}


class Corpus:
    def __init__(self, root="datasets", feats=None, tasks=TASKS):
        """feats: function recording id -> (T,768) array on the 2 s grid."""
        root = Path(root)
        self.tasks, self.graphs = tasks, load_graphs(root)
        ann = json.loads((root / "cc4d_steps.json").read_text())
        err = {r["recording_id"]: r for r in json.loads((root / "cc4d_errors.json").read_text())}
        self.classes = [(t, s) for t in tasks for s in self.graphs[t].steps]  # class id = index+1
        cid = {c: i + 1 for i, c in enumerate(self.classes)}
        self.offset = {t: cid[(t, self.graphs[t].steps[0])] for t in tasks}
        self.rec = {}
        for k, r in ann.items():
            t = r["activity_name"]
            if t not in tasks:
                continue
            tags = {(s["step_id"], s["start_time"]): {e["tag"] for e in s.get("errors", [])}
                    for s in err[k]["step_annotations"]}
            ev = sorted((s for s in r["steps"] if s["start_time"] >= 0), key=lambda s: s["start_time"])
            x = feats(k) if feats else None
            T = len(x) if feats else int(max(s["end_time"] for s in ev) / DT) + 1
            y, seg = np.zeros(T, int), []
            for s in ev:
                a = min(int(round(s["start_time"] / DT)), T - 1)
                b = min(max(int(round(s["end_time"] / DT)), a + 1), T)
                c = cid[(t, s["step_id"])]
                y[a:b] = c
                seg.append((c, a, b, tags.get((s["step_id"], s["start_time"]), set())))
            nx = np.zeros(T, int)
            for c, a, b, _ in reversed(seg):
                nx[:a] = c
            self.rec[k] = dict(task=t, x=x, y=y, next=nx, seg=seg, error=any(s["has_errors"] for s in r["steps"]))

    def folds(self, k=5, seed=0):
        """Normal videos: k stratified folds. Error videos: 1/3 development, 2/3 test."""
        r = np.random.default_rng(seed)
        F, dev, test = [[] for _ in range(k)], [], []
        off = 0
        for t in self.tasks:
            n = r.permutation(sorted(i for i, v in self.rec.items() if v["task"] == t and not v["error"]))
            for i, v in enumerate(n):
                F[(i + off) % k].append(str(v))
            off += len(n)
            e = [str(v) for v in r.permutation(sorted(i for i, v in self.rec.items() if v["task"] == t and v["error"]))]
            c = round(len(e) / 3)
            dev += e[:c]
            test += e[c:]
        return F, dev, test

    def local(self, k):
        """Column selection [background, steps of the recipe] for the recipe of recording k."""
        t = self.rec[k]["task"]
        return np.r_[0, self.offset[t] + np.arange(len(self.graphs[t].steps))]
