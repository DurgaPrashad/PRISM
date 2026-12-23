"""PRISM on one video, stage by stage: ViT -> causal temporal transformer -> task-graph errors.

python scripts/infer_video.py --sample                       downloads a real CaptainCook4D test recording
python scripts/infer_video.py --video my.mp4 --task Ramen
"""
import argparse
import json
import os
import sys
import time
import urllib.request

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from prism.engine import DT, Engine

URL = "https://huggingface.co/datasets/SabrianLinnn/captain_cook_4d/resolve/main/resolution_360p/{}_360p.mp4"
SAMPLE = json.load(open(os.path.join(os.path.dirname(__file__), "sample.json")))


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = a.add_mutually_exclusive_group(required=True)
    g.add_argument("--video"); g.add_argument("--sample", action="store_true")
    a.add_argument("--task", help="recipe name. Left out: the activity is recognised first (unreliable)")
    a.add_argument("--json", help="write the full result to this file")
    a = a.parse_args()
    e = Engine()
    if a.task and a.task not in e.graphs:
        sys.exit(f"Unknown procedure. Choose one of: {', '.join(e.graphs)}")
    if a.sample:
        a.video, a.task = f"sample_{SAMPLE['id']}.mp4", SAMPLE["task"]
        if not os.path.exists(a.video):
            print(f"Downloading recording {SAMPLE['id']} ({SAMPLE['task']}, CaptainCook4D, Apache-2.0)")
            urllib.request.urlretrieve(URL.format(SAMPLE["id"]), a.video)
    ts = lambda f: f"{int(f * DT) // 60}:{int(f * DT) % 60:02d}"
    b, t = e.backbone, time.time()
    try:
        X = e.extract(a.video, progress=lambda n: print(f"\r  {n} embeddings", end="", flush=True))
    except (ValueError, RuntimeError) as x:
        sys.exit(f"Error: {x}")
    print(f"\n[1] Vision Transformer        {b.name} ({b.level} level): {X.shape[0]} embeddings of {X.shape[1]} values, {1000 * (time.time() - t) / len(X):.0f} ms each")
    task = a.task or e.analyse_features(X, next(iter(e.graphs)))["activity"][0]["task"]
    r = e.analyse_features(X, task, "script")
    print("[2] Causal temporal transformer  activity: " + ", ".join(f"{q['task']} {q['p']:.0%}" for q in r["activity"][:3]))
    print(f"[3] Task graph '{task}': {len(r['segments'])} executed steps")
    for s in r["segments"]:
        print(f"    {ts(s['start']):>5}-{ts(s['end']):<5} {'!' if s['category'] != 'Acceptable' else ' '} {s['name'][:70]}  ({s['confidence']:.0%})")
    print("[4] Procedural errors")
    bad = [s for s in r["segments"] if s["category"] != "Acceptable"]
    for s in bad:
        print(f"    {s['category'].upper():<13} {ts(s['start'])}  score {s['score']:.2f} (limit {r['tau']:.2f})  {s['explanation']}")
    for m in r["missing"]:
        print(f"    OMITTED              {m}")
    if not bad and not r["missing"]:
        print("    none found")
    if a.json:
        json.dump(r, open(a.json, "w"), indent=1)


if __name__ == "__main__":
    main()
