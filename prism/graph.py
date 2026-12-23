"""Task graphs: prerequisites, symbolic validation of an executed step sequence."""
import json
import re
from pathlib import Path


def _norm(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())


class TaskGraph:
    """Directed acyclic graph over the steps of one recipe.

    steps: list of global step ids; pred: {step: set(prerequisite steps)}
    (START / END are dropped, only direct prerequisites are stored).
    """

    def __init__(self, name, steps, desc, pred):
        self.name, self.steps, self.desc = name, list(steps), desc
        self.pred = {s: set(pred.get(s, ())) for s in self.steps}
        self.index = {s: i for i, s in enumerate(self.steps)}

    def unmet(self, step, done):
        return self.pred[step] - set(done)

    def allowed_next(self, done):
        done = set(done)
        return [s for s in self.steps if s not in done and not self.unmet(s, done)]

    def validate(self, seq):
        """Symbolic check. Returns per-event violations and the steps never executed."""
        done, out = set(), []
        for s in seq:
            um = self.unmet(s, done)
            out.append({"step": s, "unmet": sorted(um), "repeat": s in done})
            done.add(s)
        return out, [s for s in self.steps if s not in done]


def load_graphs(root="datasets"):
    """Load CaptainCook4D graphs and map local node ids to global annotation step ids.

    Descriptions are matched on normalised text. Duplicated descriptions within a
    recipe are resolved in order of appearance.
    """
    root = Path(root)
    ann = json.loads((root / "cc4d_steps.json").read_text())
    by_task = {}
    for r in ann.values():
        d = by_task.setdefault(r["activity_name"], {})
        for s in r["steps"]:
            d.setdefault(s["step_id"], s["description"])
    files = {_norm(p.stem): p for p in (root / "task_graphs").glob("*.json")}
    graphs = {}
    for task, desc in by_task.items():
        g = json.loads(files[_norm(task)].read_text())
        pool = {}
        for sid in sorted(desc):
            pool.setdefault(_norm(desc[sid]), []).append(sid)
        local, missing = {}, []
        for k in sorted(g["steps"], key=int):
            t = g["steps"][k]
            if t in ("START", "END"):
                continue
            c = pool.get(_norm(t))
            if c:
                local[int(k)] = c.pop(0) if len(c) > 1 else c[0]
            else:
                missing.append(t)
        pred = {}
        for a, b in g["edges"]:
            if a in local and b in local:
                pred.setdefault(local[b], set()).add(local[a])
        graphs[task] = TaskGraph(task, sorted(desc), desc, pred)
        graphs[task].unmatched = missing
    return graphs
