"""Stream CaptainCook4D 360p videos, encode one frame every 2 s with DINOv2-small, keep only features.

python scripts/extract_features.py OUT_DIR [workers]
Videos are deleted after encoding. About 20 minutes on 4 vCPU for the five recipes.
"""
import os
import sys
import tempfile
import time
import urllib.request
from multiprocessing import Pool

import numpy as np

sys.path.insert(0, ".")
from prism.data import Corpus
from prism.engine import Engine

URL = "https://huggingface.co/datasets/SabrianLinnn/captain_cook_4d/resolve/main/resolution_360p/{}_360p.mp4"
OUT = sys.argv[1] if len(sys.argv) > 1 else "features"
E = None


def init():
    global E
    E = Engine.__new__(Engine)
    import onnxruntime as ort
    from pathlib import Path
    E._ort, E._opt, E.enc, E.encoder_path = ort, ort.SessionOptions(), None, Path("models/dinov2_small_int8.onnx")
    E._opt.intra_op_num_threads = 1
    E.load_encoder()


def run(k):
    out, t = f"{OUT}/{k}.npy", time.time()
    if os.path.exists(out):
        return
    with tempfile.NamedTemporaryFile(suffix=".mp4") as f:
        urllib.request.urlretrieve(URL.format(k), f.name)
        F, B = [], []
        for x in Engine.frames(f.name, 1e9):
            B.append(x)
            if len(B) == 16:
                F.append(E.encode(B)[0]); B = []
        if B:
            F.append(E.encode(B)[0])
    np.save(out, np.concatenate(F).astype(np.float16))
    print(k, round(time.time() - t), "s", flush=True)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    with Pool(int(sys.argv[2]) if len(sys.argv) > 2 else os.cpu_count(), init) as p:
        p.map(run, list(Corpus().rec), chunksize=1)
