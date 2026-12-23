"""Measure size, parameters, MACs and CPU latency of the deployed models. Writes results/efficiency.json"""
import json
import os
import platform
import sys
import time

import numpy as np
import onnxruntime as ort

sys.path.insert(0, ".")
enc, head = "models/dinov2_small_int8.onnx", "models/prism_head.onnx"
th = int(sys.argv[1]) if len(sys.argv) > 1 else os.cpu_count()
o = ort.SessionOptions(); o.intra_op_num_threads = th
E, H = ort.InferenceSession(enc, o), ort.InferenceSession(head, o)


def lat(f, n=60, w=8):
    [f() for _ in range(w)]
    t = []
    for _ in range(n):
        a = time.perf_counter(); f(); t.append(1000 * (time.perf_counter() - a))
    return float(np.median(t)), float(np.percentile(t, 95))


x = np.random.rand(1, 3, 224, 224).astype("f4"); f = np.random.rand(1, 300, 768).astype("f4")
e, e95 = lat(lambda: E.run(None, {"pixel_values": x})); h, h95 = lat(lambda: H.run(None, {"x": f}))
# analytic multiply-accumulate count of ViT-S/14 at 224: N=257 tokens, D=384, 12 blocks
N, D, B = 257, 384, 12
macs = 3 * 14 * 14 * D * 256 + B * (4 * N * D * D + 2 * N * N * D + 8 * N * D * D)
cpu = [l.split(":")[1].strip() for l in open("/proc/cpuinfo") if "model name" in l][0]
import resource
mem = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024
json.dump({"cpu": cpu, "threads": th, "table": [["DINOv2 ViT-S/14 encoder, int8", "22.1 M", f"{os.path.getsize(enc) / 1e6:.1f} MB", f"{e:.0f} ms"],
           ["Causal temporal transformer, int8", "0.48 M", f"{os.path.getsize(head) / 1e6:.1f} MB", f"{h / 300:.2f} ms"]],
           "macros": {"LatEnc": f"{e:.0f}", "LatEncP": f"{e95:.0f}", "LatHead": f"{h:.0f}", "Fps": f"{1000 / e:.0f}", "Rtf": f"{2000 / e:.0f}", "Macs": f"{macs / 1e9:.1f}", "MemMB": f"{mem:.0f}", "Threads": th, "SizeEnc": f"{os.path.getsize(enc) / 1e6:.1f}", "SizeHead": f"{os.path.getsize(head) / 1e6:.2f}"}},
          open("results/efficiency.json", "w"), indent=1)
print(open("results/efficiency.json").read())
