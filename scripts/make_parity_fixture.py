"""Random features -> real temporal head -> Python engine. The website test replays the same head outputs."""
import json
import os
import sys

import numpy as np

sys.path.insert(0, ".")
from prism.engine import Engine

e = Engine("models")
r = np.random.default_rng(3)
mu = np.repeat(r.normal(size=(9, 768)) * 2, 12, 0)
X = (mu + r.normal(size=mu.shape)).astype("f4")
o = e.head.run(["step", "next", "z", "task"], {"x": X[None]})
R = lambda a: np.round(a[0].astype(float), 6).tolist()
t = "Ramen"


class Fixed:  # feed the rounded outputs back so both sides see identical numbers
    def run(self, names, _):
        return [np.array(R(a))[None] for a in o]


e.head = Fixed()
os.makedirs("tests/fixtures", exist_ok=True)
json.dump({"task": t, "step": R(o[0]), "next": R(o[1]), "z": R(o[2]), "act": R(o[3]), "expected": e.analyse_features(X, t)}, open("tests/fixtures/parity.json", "w"))
