"""Vector diagrams for the paper, slides, README and website (matplotlib, SVG + PDF + PNG)."""
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch, Rectangle

plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 9, "svg.fonttype": "path", "pdf.fonttype": 42})
NAVY, STEEL, AMBER, PALE, LINE, MUT = "#0F2038", "#2F5D8C", "#E8A33D", "#EAF0F6", "#B9C6D6", "#55637A"


def fig(w, h):
    f, a = plt.subplots(figsize=(w, h)); a.set_xlim(0, w * 10); a.set_ylim(0, h * 10); a.axis("off")
    f.subplots_adjust(0, 0, 1, 1)
    return f, a


def box(a, x, y, w, h, t, s="", fc=PALE, tc=NAVY, ec=STEEL, fs=9, sf=7.5):
    a.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0,rounding_size=.8", fc=fc, ec=ec, lw=1))
    a.text(x + w / 2, y + h / 2 + (len(s.split("\n")) * 0.95 if s else 0), t, ha="center", va="center", color=tc, fontsize=fs, weight="bold", linespacing=1.15)
    if s:
        a.text(x + w / 2, y + h / 2 - 1.3, s, ha="center", va="center", color=tc if fc in (NAVY, STEEL, AMBER) else MUT, fontsize=sf, linespacing=1.25)


def arr(a, p, q, c=NAVY, st="-", rad=0):
    a.add_patch(FancyArrowPatch(p, q, arrowstyle="-|>", mutation_scale=10, color=c, lw=1.2, linestyle=st, connectionstyle=f"arc3,rad={rad}", shrinkA=0, shrinkB=0))


def save(f, n):
    for e in ("svg", "pdf", "png"):
        f.savefig(f"assets/figures/{n}.{e}", dpi=220)
    f.savefig(f"frontend/public/figures/{n}.svg"); plt.close(f)


# 1 architecture -------------------------------------------------------------
f, a = fig(10, 4.3)
Y, H = 25, 13
B = [("Video", "file or camera\n1 frame / 2 s"), ("Vision\nTransformer", "DINOv2 ViT-S/14, frozen\n256 patches + CLS"), ("Causal temporal\ntransformer", "2 layers, 4 heads\nwindow 64 frames"), ("Graph-constrained\nbeam filter", "task graph as a\nsoft constraint"), ("Error scoring", "$A = \\lambda_1\\phi_1 + \\lambda_2\\phi_2 + \\lambda_3 V$\nconformal limit"), ("Explanation", "what, when, why,\nimage regions")]
xs = [1.5 + i * 16.5 for i in range(6)]
for i, (x, (t, s)) in enumerate(zip(xs, B)):
    box(a, x, Y, 14, H, t, s, fc=NAVY if i in (1, 2) else PALE, tc="white" if i in (1, 2) else NAVY, fs=8.6, sf=7.2)
    if i:
        arr(a, (xs[i - 1] + 14, Y + H / 2), (x, Y + H / 2))
a.text(xs[1] + 14 + 1.25, Y + H / 2 + 1.5, "$x_t$", ha="center", fontsize=9)
box(a, xs[2] - 3, 9, 9.4, 7, "Step", "$p_t(y)$"); box(a, xs[2] + 7.6, 9, 9.4, 7, "Next step", "$q_t(y)$")
box(a, xs[2] + 18.2, 9, 9.4, 7, "Embedding", "$z_t$"); box(a, xs[2] - 13.6, 9, 9.4, 7, "Activity", "$a_t$")
for dx in (-8.9, 1.7, 12.3, 22.9):
    arr(a, (xs[2] + 7, Y), (xs[2] + dx, 16.1), c=STEEL)
box(a, xs[3] + 15.2, 1, 15.5, 6, "Normal prototypes", "from correct videos only", fc="white")
arr(a, (xs[4] + 7, 7), (xs[4] + 7, Y), c=AMBER)
box(a, xs[5] - 1, 9, 15, 7, "Alerts", "omitted, repeated, out\nof order, wrong action", fc=AMBER, ec=AMBER, sf=7)
arr(a, (xs[5] + 7, Y), (xs[5] + 7, 16.1))
box(a, xs[3] + .5, 1, 13, 6, "Task graph", "prerequisites", fc="white")
arr(a, (xs[3] + 12.6, 7), (xs[3] + 12.6, Y), c=AMBER)
save(f, "architecture")

# 2 vision transformer -------------------------------------------------------
f, a = fig(8, 3)
for i in range(4):
    for j in range(4):
        a.add_patch(Rectangle((2 + i * 3, 9 + j * 3), 2.7, 2.7, fc=[PALE, "#CBD9E8", "#A9C0D8"][(i * 3 + j) % 3], ec="white"))
a.text(8, 6.4, "frame 224 x 224\n16 x 16 patches", ha="center", va="center", fontsize=8, color=MUT)
arr(a, (14.6, 15), (18, 15)); box(a, 18, 9.5, 11, 11, "Patch\nembedding", "+ position\n+ CLS token")
arr(a, (29, 15), (32.4, 15)); box(a, 32.4, 7.5, 17, 15, "12 transformer blocks", "multi-head self-attention\nMLP, residual, LayerNorm\nweights frozen", fc=NAVY, tc="white")
arr(a, (49.4, 18), (54, 21.5)); arr(a, (49.4, 12), (54, 8.5))
box(a, 54, 18, 11, 7, "CLS", "384-d"); box(a, 54, 5, 11, 7, "Patch mean", "384-d")
arr(a, (65, 21.5), (69, 16.5)); arr(a, (65, 8.5), (69, 13.5)); box(a, 69, 10.5, 9.5, 9, "$x_t$", "768-d")
save(f, "vit")

# 3 causal attention ---------------------------------------------------------
f, a = fig(5, 3.2)
n = 12
for i in range(n):
    for j in range(n):
        ok = j <= i and i - j < 7
        a.add_patch(Rectangle((9 + j * 1.9, 27 - i * 1.9), 1.75, 1.75, fc=STEEL if ok else "#F1F4F8", alpha=(0.35 + 0.65 * 0.75 ** (i - j)) if ok else 1, ec="none"))
a.text(20, 30.3, "attended frame (past to future)", ha="center", fontsize=8, color=MUT); a.text(6.5, 17, "query frame", rotation=90, va="center", fontsize=8, color=MUT)
a.text(34, 24, "Past frames only", fontsize=9, weight="bold", color=NAVY); a.text(34, 18.6, "Nearby frames weigh\nmore (distance bias)", fontsize=8, color=MUT)
a.text(34, 12.6, "Limited window", fontsize=8, color=MUT); a.text(34, 8.4, "Future is masked", fontsize=8, color=MUT)
save(f, "causal_attention")

# 4 reasoning ----------------------------------------------------------------
f, a = fig(8, 3.4)
a.text(1, 31.4, "Task graph", weight="bold", color=NAVY)
P = {"1": (4, 24), "2": (4, 12), "3": (15, 18), "4": (26, 18)}
for p, q in (("1", "3"), ("2", "3"), ("3", "4")):
    arr(a, (P[p][0] + 2.4, P[p][1]), (P[q][0] - 2.5, P[q][1]))
for k, (x, y) in P.items():
    a.add_patch(plt.Circle((x, y), 2.4, fc=PALE, ec=STEEL)); a.text(x, y, k, ha="center", va="center", weight="bold", color=NAVY)
a.text(1, 5, "Step 3 needs steps 1 and 2.\nStep 4 needs step 3.", fontsize=8, color=MUT, va="center")
for y, t, S, w in ((26, "Correct", "1234", ""), (19, "Out of order", "1324", "3"), (12, "Omitted", "134", "3"), (5, "Repeated", "12334", "R")):
    a.text(35, y, t, va="center", color=NAVY, weight="bold", fontsize=8.5)
    seen = set()
    for i, s in enumerate(S):
        bad = (s in w and s not in seen) or (w == "R" and i == 3); seen.add(s)
        a.add_patch(Rectangle((47 + i * 4.6, y - 1.9), 4.1, 3.8, fc=AMBER if bad else PALE, ec=AMBER if bad else STEEL)); a.text(47 + i * 4.6 + 2.05, y, s, ha="center", va="center", color=NAVY)
    a.text(71.2, y, {"Correct": "", "Out of order": "2 not done yet", "Omitted": "2 never seen", "Repeated": "3 done twice"}[t], fontsize=7.5, va="center", color=MUT)
save(f, "reasoning")

# 5 error score --------------------------------------------------------------
f, a = fig(8, 3.4)
R = [("Next-step surprise", "$S=-\\log q_{s-1}(y)$", "$\\phi_1$"), ("Prototype distance", "$D=\\mathrm{mean}_{worst\\ half}\\,(1-\\max_k z_t^\\top c_{y,k})$", "$\\phi_2$"), ("Graph violation", "$V\\in\\{0,1\\}$: early, late, repeated", "$V$")]
for i, (t, s, p) in enumerate(R):
    y = 24 - i * 10.5
    box(a, 1, y, 31, 8, t, s, sf=8); box(a, 37, y, 11 if i < 2 else 5, 8, p, "empirical CDF" if i < 2 else "", fc="white")
    arr(a, (32, y + 4), (37, y + 4)); arr(a, ((48 if i < 2 else 42), y + 4), (54, 18), c=STEEL)
box(a, 54, 13.5, 11, 9, "$A$", "weighted sum", fc=NAVY, tc="white", fs=12); arr(a, (65, 18), (69, 18))
box(a, 69, 13.5, 10, 9, r"$A\geq\tau$", "alert", fc=AMBER, ec=AMBER)
a.text(74, 7.6, "$\\tau$: conformal quantile\non normal videos", ha="center", fontsize=7.5, color=MUT)
save(f, "error_score")

# 6 preprocessing ------------------------------------------------------------
f, a = fig(8, 1.5)
T = [("Decode", "360p, 30 fps"), ("Sample", "1 frame / 2 s"), ("Resize", "224 x 224"), ("Normalize", "ImageNet stats"), ("Batch", "8 to 16 frames"), ("Encode", "ViT features")]
for i, (t, s) in enumerate(T):
    box(a, 1 + i * 13.2, 3, 11.2, 9, t, s, sf=7)
    if i:
        arr(a, (1 + i * 13.2 - 2, 7.5), (1 + i * 13.2, 7.5))
save(f, "preprocessing")
