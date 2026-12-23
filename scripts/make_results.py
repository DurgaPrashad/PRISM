"""Turn results/*.json into paper tables, macros, plots and the website's result file. No number is typed by hand."""
import json
import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

NAVY, STEEL, AMBER, GREY = "#0F2038", "#2F5D8C", "#E8A33D", "#A9B7C8"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 8, "axes.spines.top": False, "axes.spines.right": False, "svg.fonttype": "path", "pdf.fonttype": 42})
R = {n: json.load(open(f"results/{n}.json")) for n in ("dinov2", "egovlp")}
SY, EF = json.load(open("results/symbolic24.json")), json.load(open("results/efficiency.json"))
OM = json.load(open("results/omission_dinov2.json"))
os.makedirs("paper/generated", exist_ok=True)
D, G = R["dinov2"], R["egovlp"]


def get(r, *path):
    v = [f for f in r["folds"]]
    for p in path:
        v = [x[p] for x in v]
    return np.array(v, float)


ms = lambda x, d=1, k=1: f"{np.mean(x) * k:.{d}f}"
pm = lambda x, d=1, k=1: f"{np.mean(x) * k:.{d}f}{{\\scriptsize$\\pm${np.std(x) * k:.{d}f}}}"
M = {}


def tab(name, rows):
    open(f"paper/generated/{name}.tex", "w").write("\n".join(" & ".join(map(str, r)) + r" \\" if r != "-" else r"\midrule" for r in rows) + "\n")


DEC = [("argmax", "Frame argmax"), ("no_graph", "Beam, no graph"), ("hard_graph", "Beam, hard graph"), ("prism_online", "PRISM (online)"), ("prism_final", "PRISM (end of video)")]
rows = []
for r, n in ((G, "EgoVLP (TimeSformer-B)"), (D, "DINOv2-S (ours)")):
    rows += [[r"\multicolumn{7}{l}{\textit{" + n + "}}"]] if not rows else ["-", [r"\multicolumn{7}{l}{\textit{" + n + "}}"]]
    for k, t in DEC:
        rows.append([t] + [ms(get(r, "seg", s, k, m)) for s in ("normal", "error") for m in ("f1_50", "acc", "edit")])
tab("tas", rows)
DET = [("prego_style", "Next-step mismatch (PREGO-style)"), ("egoped_style", "Prototype threshold (EgoPED-style)"), ("sequence", "$\\phi_1$ surprise only"), ("prototype", "$\\phi_2$ prototype only"), ("transition", "$V$ graph only"), ("seq+proto", "$\\phi_1+\\phi_2$"), ("uniform", "All, equal weights"), ("prism", "\\textbf{PRISM, selected weights}")]
rows = []
for k, t in DET:
    rows.append([t] + [pm(get(D, "det", k, m), 1, 100) for m in ("auroc", "auprc")] + [ms(get(D, "det", k, m), 1, 100) for m in ("auroc_order", "auroc_exec")] + [ms(get(G, "det", k, "auroc"), 1, 100)])
    if k == "egoped_style":
        rows.append("-")
tab("det", rows)
rows = []
for k, t in [("always", "Always alarm"), ("prego_style", "PREGO-style"), ("egoped_style", "EgoPED-style"), ("graph_only", "Graph only"), ("0.05", "PRISM, $\\alpha{=}0.05$"), ("0.1", "PRISM, $\\alpha{=}0.10$"), ("0.2", "PRISM, $\\alpha{=}0.20$"), ("0.3", "PRISM, $\\alpha{=}0.30$")]:
    rows.append([t] + [ms(get(D, "conformal", k, m), 1, 100) for m in ("p", "r", "f1", "fpr_normal")])
    if k == "graph_only":
        rows.append("-")
tab("conf", rows)
rows = []
for t, o in D["loro"].items():
    rows.append([t, o["n_support"], f"{o['majority']:.1f}"] + [f"{o[k]['acc']:.1f}" for k in ("raw_vit", "prism_z", "prism_z+graph")] + [f"{G['loro'][t]['prism_z']['acc']:.1f}"])
L = lambda k: np.mean([o[k]["acc"] for o in D["loro"].values()])
rows += ["-", ["Mean", "", f"{np.mean([o['majority'] for o in D['loro'].values()]):.1f}"] + [f"{L(k):.1f}" for k in ("raw_vit", "prism_z", "prism_z+graph")] + [f"{np.mean([o['prism_z']['acc'] for o in G['loro'].values()]):.1f}"]]
tab("loro", rows)
rows = [[n] + [f"{100 * v:.1f}" for v in SY["order_step"][k]] + [f"{100 * SY['false_alarm_normal'][k]:.1f}"] for k, n in (("prerequisite only", "Early (unmet prerequisite)"), ("prerequisite + late", "Early + late"), ("full (with repeats)", "Early + late + repeat"))]
tab("symbolic", rows)
rows = [[n, a, b, c] for n, a, b, c in EF["table"]]
tab("eff", rows)

rows = [[n] + [f"{100 * v:.1f}" for v in np.mean(OM[k], 0)] for k, n in (("decoded only", "Not decoded"), ("0.3", "Not decoded, peak below 30\\% limit"), ("0.2", "Not decoded, peak below 20\\% limit"), ("0.1", "Not decoded, peak below 10\\% limit"))]
tab("omission", rows)
nf = len(D["folds"])
lam = np.mean([f["lambda"] for f in D["folds"]], 0)
M.update(TASAccOn=ms(get(D, "seg", "all", "prism_online", "acc")), TASAccFin=ms(get(D, "seg", "all", "prism_final", "acc")), TASFFin=ms(get(D, "seg", "all", "prism_final", "f1_50")), TASFArg=ms(get(D, "seg", "all", "argmax", "f1_50")),
         TASEditFin=ms(get(D, "seg", "all", "prism_final", "edit")), TASEditArg=ms(get(D, "seg", "all", "argmax", "edit")), TASAccArg=ms(get(D, "seg", "all", "argmax", "acc")), TASAccEgo=ms(get(G, "seg", "all", "prism_final", "acc")), TASFEgo=ms(get(G, "seg", "all", "prism_final", "f1_50")),
         TASFHard=ms(get(D, "seg", "all", "hard_graph", "f1_50")), TASFOn=ms(get(D, "seg", "all", "prism_online", "f1_50")), TASFNo=ms(get(D, "seg", "all", "no_graph", "f1_50")),
         ActAcc=ms(get(D, "activity_acc"), 1, 100), ActAccEgo=ms(get(G, "activity_acc"), 1, 100), NextAcc=ms(get(D, "next_step_acc_normal"), 1, 100), NextAccEgo=ms(get(G, "next_step_acc_normal"), 1, 100),
         DetAUC=ms(get(D, "det", "prism", "auroc"), 1, 100), DetAUCsd=f"{np.std(get(D, 'det', 'prism', 'auroc')) * 100:.1f}", DetAP=ms(get(D, "det", "prism", "auprc"), 1, 100), DetPrego=ms(get(D, "det", "prego_style", "auroc"), 1, 100), DetEgoped=ms(get(D, "det", "egoped_style", "auroc"), 1, 100),
         DetGraph=ms(get(D, "det", "transition", "auroc"), 1, 100), DetGraphAP=ms(get(D, "det", "transition", "auprc"), 1, 100), DetProto=ms(get(D, "det", "prototype", "auroc"), 1, 100), DetSeq=ms(get(D, "det", "sequence", "auroc"), 1, 100), DetOrder=ms(get(D, "det", "prism", "auroc_order"), 1, 100), DetExec=ms(get(D, "det", "prism", "auroc_exec"), 1, 100), DetExecProto=ms(get(D, "det", "prototype", "auroc_exec"), 1, 100),
         DetUniform=ms(get(D, "det", "uniform", "auroc"), 1, 100), Base=ms(get(D, "base_rate"), 1, 100), NSeg=int(np.mean(get(D, "n_seg"))), NErr=int(np.mean(get(D, "n_err"))),
         LamA=f"{lam[0]:.2f}", LamB=f"{lam[1]:.2f}", LamC=f"{lam[2]:.2f}", EAUC=ms(get(D, "e2e", "auroc"), 1, 100), EAP=ms(get(D, "e2e", "auprc"), 1, 100), EBase=ms(get(D, "e2e", "base"), 1, 100), EP=ms(get(D, "e2e", "p"), 1, 100), ER=ms(get(D, "e2e", "r"), 1, 100), EF=ms(get(D, "e2e", "f1"), 1, 100),
         OmF=ms(get(D, "omission")[:, 2], 1, 100), OrF=ms(get(D, "order")[:, 2], 1, 100), OrP=ms(get(D, "order")[:, 0], 1, 100), OrR=ms(get(D, "order")[:, 1], 1, 100),
         ConfF=ms(get(D, "conformal", "0.2", "f1"), 1, 100), ConfP=ms(get(D, "conformal", "0.2", "p"), 1, 100), ConfR=ms(get(D, "conformal", "0.2", "r"), 1, 100), ConfFPR=ms(get(D, "conformal", "0.2", "fpr_normal"), 1, 100), ConfFPRa=ms(get(D, "conformal", "0.1", "fpr_normal"), 1, 100),
         SymEarly=f"{100 * SY['order_step']['prerequisite only'][2]:.1f}", SymLate=f"{100 * SY['order_step']['prerequisite + late'][2]:.1f}", SymOm=f"{100 * SY['omission'][2]:.1f}", SymFA=f"{100 * SY['false_alarm_normal']['prerequisite + late']:.1f}", SymEv=SY["events"],
         LoroRaw=f"{L('raw_vit'):.1f}", LoroZ=f"{L('prism_z'):.1f}", LoroG=f"{L('prism_z+graph'):.1f}", LoroMaj=f"{np.mean([o['majority'] for o in D['loro'].values()]):.1f}", Frames=f"{D['frames']:,}", NFold=nf, NTrain=f"{np.mean(get(D, 'n_train')):.0f}")
o1, o2 = np.mean(OM["decoded only"], 0) * 100, np.mean(OM["0.2"], 0) * 100
M.update(OmAP=f"{o1[0]:.1f}", OmAR=f"{o1[1]:.1f}", OmAF=f"{o1[2]:.1f}", OmBP=f"{o2[0]:.1f}", OmBR=f"{o2[1]:.1f}", OmBF=f"{o2[2]:.1f}", OmPrev=f"{100 * np.mean(OM['prevalence']):.1f}")
M.update(EF["macros"])
open("paper/generated/macros.tex", "w").write("".join(f"\\newcommand{{\\{k}}}{{{v}}}\n" for k, v in M.items()))
json.dump(M, open("results/summary.json", "w"), indent=1)


def save(f, n):
    for e in ("pdf", "png", "svg"):
        f.savefig(f"assets/figures/{n}.{e}", dpi=220, bbox_inches="tight")
    f.savefig(f"frontend/public/figures/{n}.svg", bbox_inches="tight"); plt.close(f)


f, a = plt.subplots(figsize=(3.4, 2.3))
N = [("Next-step mismatch\n(PREGO-style)", "prego_style"), ("Prototype threshold\n(EgoPED-style)", "egoped_style"), ("Surprise only", "sequence"), ("Prototype only", "prototype"), ("Graph only", "transition"), ("PRISM", "prism")]
v = [get(D, "det", k, "auroc") * 100 for _, k in N]
a.barh(range(len(N)), [x.mean() for x in v], xerr=[x.std() for x in v], color=[GREY, GREY, STEEL, STEEL, STEEL, AMBER], height=.62, error_kw=dict(lw=.8, ecolor=NAVY))
for i, x in enumerate(v):
    a.text(x.mean() + x.std() + 1, i, f"{x.mean():.1f}", va="center")
a.axvline(50, color=NAVY, lw=.8, ls="--"); a.text(50.4, -.95, "chance", fontsize=7, color=NAVY); a.set_yticks(range(len(N)), [n for n, _ in N]); a.invert_yaxis(); a.set_xlim(35, 85); a.set_xlabel("AUROC, error vs. correct step (%)")
save(f, "result_auroc")
f, a = plt.subplots(figsize=(3.4, 2.1))
al = [.05, .1, .2, .3]; y = np.array([get(D, "conformal", str(x), "fpr_normal") * 100 for x in al])
a.plot([0, 35], [0, 35], color=GREY, ls="--", lw=1); a.text(27, 23, "target", color="#55637A", fontsize=7)
a.errorbar(np.array(al) * 100, y.mean(1), yerr=y.std(1), color=STEEL, marker="o", ms=4, lw=1.4, capsize=2); a.set_xlabel("Allowed false-alarm rate $\\alpha$ (%)"); a.set_ylabel("Measured on held-out\nnormal videos (%)"); a.set_xlim(0, 35); a.set_ylim(0)
save(f, "result_conformal")
num = lambda s: s.split("{\\scriptsize")[0]
json.dump({"headline": f"On held-out recordings of five recipes from CaptainCook4D, PRISM separates wrong steps from correct ones with an AUROC of {M['DetAUC']}% when step boundaries are known, compared with {M['DetPrego']}% for plain next-step mismatch and {M['DetEgoped']}% for a prototype threshold. Recognizing the steps themselves is still hard: {M['TASAccFin']}% of frames are labeled correctly.",
           "macros": M, "tas": [[t] + [ms(get(r, "seg", "all", k, m)) for m in ("acc", "edit", "f1_50")] for r, p in ((G, "EgoVLP: "), (D, "DINOv2: ")) for k, t0 in DEC for t in [p + t0]],
           "det": [[t.replace("$\\phi_1$ surprise", "Surprise").replace("$\\phi_2$ prototype", "Prototype").replace("$V$ graph", "Graph").replace("$\\phi_1+\\phi_2$", "Surprise + prototype").replace("\\textbf{", "").replace("}", "")] + [ms(get(D, "det", k, m), 1, 100) for m in ("auroc", "auprc", "auroc_order", "auroc_exec")] for k, t in DET],
           "eff": EF["table"]}, open("frontend/public/data/results.json", "w"), indent=1)
print(json.dumps(M, indent=0))
