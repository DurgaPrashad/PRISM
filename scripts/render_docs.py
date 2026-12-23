"""README.md, MODEL_CARD.md and EXPERIMENTS.md from documentation/templates and results/summary.json.
Run after make_results.py, so that no number is typed by hand."""
import json
import re

LIVE = "https://prism-vit.vercel.app"
M = json.load(open("results/summary.json"))


def table(name, head):
    rows = [r.strip().rstrip("\\").strip() for r in open(f"paper/generated/{name}.tex") if "&" in r and "multicolumn" not in r]
    out = [head, "|" + "---|" * (head.count("|") - 1)]
    for r in rows:
        r = re.sub(r"\\sd\{([^}]*)\}", r" ± \1", r)
        r = re.sub(r"\\(?:textbf|textit|emph)\{([^{}]*)\}", r"\1", r).replace("$\\pm$", " ± ")
        r = r.replace("$\\alpha{=}", "alpha = ").replace("$\\phi_1$", "surprise").replace("$\\phi_2$", "prototype").replace("$V$", "graph").replace("\\%", "%").replace("$", "")
        r = re.sub(r"\{\\scriptsize\s*([^}]*)\}", r"\1", r)
        for k in ("surprise", "prototype", "graph"):
            r = r.replace(f"{k} {k}", k)
        r = r.replace("\\phi_1", "surprise").replace("\\phi_2", "prototype").replace("{,}", ",")
        out.append("| " + " | ".join(c.strip() for c in r.split("&")) + " |")
    return "\n".join(out)


def sample():
    r = json.load(open("frontend/public/data/sample_1_30.json"))
    t = lambda f: f"{int(f * r['dt']) // 60}:{int(f * r['dt']) % 60:02d}"
    L = [f"[1] Vision Transformer        dinov2-small (frame level): {r['frames']} embeddings of 768 values",
         f"[2] Causal temporal transformer  activity: {r['activity'][0]['task']} {r['activity'][0]['p']:.0%}", f"[3] Task graph '{r['task']}': {len(r['segments'])} executed steps"]
    L += [f"    {t(s['start']):>5}-{t(s['end']):<5} {'!' if s['category'] != 'Acceptable' else ' '} {s['name'][:60]}  ({s['confidence']:.0%})" for s in r["segments"]]
    L += ["[4] Procedural errors"] + [f"    {s['category'].upper():<13} {t(s['start'])}  needs \"{s['unmet'][0]}\" first" if s["unmet"] else f"    {s['category'].upper():<13} {t(s['start'])}" for s in r["segments"] if s["category"] != "Acceptable"]
    return "\n".join(L + [f"    OMITTED              {m}" for m in r["missing"]])


M |= {"LIVE": LIVE, "SAMPLE_OUT": sample(),
      "T_DET": table("det", "| Score | AUROC % | AUPRC % | Order errors | Wrong actions | EgoVLP features, AUROC % |"),
      "T_CONF": table("conf", "| Rule | Precision % | Recall % | F1 % | False alarms, correct videos % |"),
      "T_TAS": table("tas", "| Decoder | F1@0.5, correct | Accuracy, correct | Edit, correct | F1@0.5, errors | Accuracy, errors | Edit, errors |")}
for n in ("README", "MODEL_CARD", "EXPERIMENTS"):
    s = re.sub(r"\{\{(\w+)\}\}", lambda m: str(M[m[1]]), open(f"documentation/templates/{n}.md").read())
    open(f"{n}.md", "w").write(s)
