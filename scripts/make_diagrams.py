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
    a.text(x + w / 2, y + h / 2 + (len(s.split("\n")) * 0.95 * sf / 7.5 if s else 0), t, ha="center", va="center", color=tc, fontsize=fs, weight="bold", linespacing=1.15)
    if s:
        a.text(x + w / 2, y + h / 2 - 1.3 * (sf / 7.5) ** 2, s, ha="center", va="center", color=tc if fc in (NAVY, STEEL, AMBER) else MUT, fontsize=sf, linespacing=1.25)


def arr(a, p, q, c=NAVY, st="-", rad=0):
    a.add_patch(FancyArrowPatch(p, q, arrowstyle="-|>", mutation_scale=10, color=c, lw=1.2, linestyle=st, connectionstyle=f"arc3,rad={rad}", shrinkA=0, shrinkB=0))


def save(f, n):
    for e in ("svg", "pdf", "png"):
        f.savefig(f"assets/figures/{n}.{e}", dpi=220)
    f.savefig(f"frontend/public/figures/{n}.svg"); plt.close(f)


# 1 architecture -------------------------------------------------------------
f, a = fig(10, 4.5)
Y, H = 26, 15
B = [("Video", "file or camera\n1 frame / 2 s"), ("Vision\nTransformer", "DINOv2, frozen\n256 patches + CLS"), ("Causal temporal\ntransformer", "2 layers, 4 heads\nwindow 64 frames"), ("Task-graph\nbeam filter", "task graph as a\nsoft constraint"), ("Error scoring", "$A = \\lambda_1\\phi_1 + \\lambda_2\\phi_2 + \\lambda_3 V$\nconformal limit"), ("Explanation", "what, when, why,\nimage regions")]
xs = [1.5 + i * 16.5 for i in range(6)]
for i, (x, (t, s)) in enumerate(zip(xs, B)):
    box(a, x, Y, 14, H, t, s, fc=NAVY if i in (1, 2) else PALE, tc="white" if i in (1, 2) else NAVY, fs=10.2, sf=8.8)
    if i:
        arr(a, (xs[i - 1] + 14, Y + H / 2), (x, Y + H / 2))
a.text(xs[1] + 14 + 1.25, Y + H / 2 + 1.5, "$x_t$", ha="center", fontsize=11)
box(a, xs[2] - 3, 8.6, 10, 7.8, "Step", "$p_t(y)$", fs=9.6, sf=9.5); box(a, xs[2] + 7.6, 8.6, 10, 7.8, "Next step", "$q_t(y)$", fs=9.6, sf=9.5)
box(a, xs[2] + 18.2, 8.6, 10, 7.8, "Embedding", "$z_t$", fs=9.6, sf=9.5); box(a, xs[2] - 13.6, 8.6, 10, 7.8, "Activity", "$a_t$", fs=9.6, sf=9.5)
for dx in (-8.9, 1.7, 12.3, 22.9):
    arr(a, (xs[2] + 7, Y), (xs[2] + dx, 16.5), c=STEEL)
box(a, xs[3] + 14.6, .4, 17.4, 6.8, "Normal prototypes", "from correct videos", fc="white", fs=9.8, sf=8.8)
arr(a, (xs[4] + 7, 7.2), (xs[4] + 7, Y), c=AMBER)
box(a, xs[5] - 1.6, 8, 16.6, 9, "Alerts", "omitted, repeated, out\nof order, wrong action", fc=AMBER, ec=AMBER, fs=10.2, sf=8.4)
arr(a, (xs[5] + 7, Y), (xs[5] + 7, 17.1))
box(a, xs[3] + .3, .4, 13, 6.8, "Task graph", "prerequisites", fc="white", fs=9.8, sf=8.8)
arr(a, (xs[3] + 12.6, 7.2), (xs[3] + 12.6, Y), c=AMBER)
save(f, "architecture")

# 2 vision transformer -------------------------------------------------------
f, a = fig(8, 2.9)
for i in range(4):
    for j in range(4):
        a.add_patch(Rectangle((2 + i * 3, 9 + j * 3), 2.7, 2.7, fc=[PALE, "#CBD9E8", "#A9C0D8"][(i * 3 + j) % 3], ec="white"))
a.text(8, 5.4, "frame 224 x 224\n16 x 16 patches", ha="center", va="center", fontsize=11, color=MUT)
arr(a, (14.2, 15), (17.6, 15)); box(a, 17.6, 8, 12, 14, "Patch\nembedding", "+ position\n+ CLS token", fs=11, sf=9.5)
arr(a, (29.6, 15), (32.4, 15)); box(a, 32.4, 6, 18, 18, "12 transformer\nblocks", "self-attention, MLP\nweights frozen", fc=NAVY, tc="white", fs=10.5, sf=9.5)
arr(a, (50.4, 18), (54, 21.5)); arr(a, (50.4, 12), (54, 8.5))
box(a, 54, 18, 11, 7, "CLS", "384-d", fs=11, sf=10); box(a, 54, 5, 11, 7, "Mean", "384-d", fs=11, sf=10)
arr(a, (65, 21.5), (69, 16.5)); arr(a, (65, 8.5), (69, 13.5)); box(a, 69, 10.5, 9.5, 9, "$x_t$", "768-d", fs=12, sf=10)
save(f, "vit")

# 3 causal attention ---------------------------------------------------------
f, a = fig(5.4, 3.2)
n = 12
for i in range(n):
    for j in range(n):
        ok = j <= i and i - j < 7
        a.add_patch(Rectangle((9 + j * 1.9, 27 - i * 1.9), 1.75, 1.75, fc=STEEL if ok else "#F1F4F8", alpha=(0.35 + 0.65 * 0.75 ** (i - j)) if ok else 1, ec="none"))
a.text(20, 30.3, "attended frame (past to future)", ha="center", fontsize=11, color=MUT); a.text(6.5, 17, "query frame", rotation=90, va="center", fontsize=11, color=MUT)
a.text(33.5, 24, "Past frames only", fontsize=12, weight="bold", color=NAVY); a.text(33.5, 18.6, "Nearby frames weigh\nmore", fontsize=11, color=MUT)
a.text(33.5, 12.6, "Limited window", fontsize=11, color=MUT); a.text(33.5, 8.4, "Future is masked", fontsize=11, color=MUT)
save(f, "causal_attention")

# 4 reasoning ----------------------------------------------------------------
f, a = fig(5, 2.7)
a.text(.8, 24, "Task graph", weight="bold", color=NAVY, fontsize=10)
P = {"1": (2.8, 18.5), "2": (2.8, 9.5), "3": (9.6, 14), "4": (16.4, 14)}
for p, q in (("1", "3"), ("2", "3"), ("3", "4")):
    arr(a, (P[p][0] + 1.9, P[p][1] + (-.6 if p == "1" else .6 if p == "2" else 0)), (P[q][0] - 2, P[q][1] + (.8 if p == "1" else -.8 if p == "2" else 0)))
for k, (x, y) in P.items():
    a.add_patch(plt.Circle((x, y), 1.95, fc=PALE, ec=STEEL)); a.text(x, y, k, ha="center", va="center", weight="bold", color=NAVY, fontsize=10)
a.text(.8, 3.4, "3 needs 1 and 2,\n4 needs 3", fontsize=8.5, color=MUT, va="center")
for y, t, S, w in ((23, "Correct", "1234", ""), (16.4, "Out of order", "1324", "3"), (9.8, "Omitted", "134", "3"), (3.2, "Repeated", "12334", "R")):
    a.text(20.4, y + (1.1 if t != "Correct" else 0), t, va="center", color=NAVY, weight="bold", fontsize=9)
    a.text(20.4, y - 1.3, {"Correct": "", "Out of order": "2 not done yet", "Omitted": "2 never seen", "Repeated": "3 done twice"}[t], fontsize=8.5, va="center", color=MUT)
    seen = set()
    for i, s in enumerate(S):
        bad = (s in w and s not in seen) or (w == "R" and i == 3); seen.add(s)
        a.add_patch(Rectangle((32 + i * 3.5, y - 1.6), 3.1, 3.2, fc=AMBER if bad else PALE, ec=AMBER if bad else STEEL)); a.text(33.55 + i * 3.5, y, s, ha="center", va="center", color=NAVY, fontsize=9.5)
save(f, "reasoning")

# 5 error score --------------------------------------------------------------
f, a = fig(5, 2.7)
R = [("Next-step surprise", "$S=-\\log q_{s-1}(y)$", "$\\phi_1(S)$"), ("Prototype distance", "$D$: far from normal", "$\\phi_2(D)$"), ("Graph violation", "early, late, repeated", "$V$")]
for i, (t, s, p) in enumerate(R):
    y = 19 - i * 8.7
    box(a, .5, y, 16.6, 7, t, s, sf=8.5, fs=9); box(a, 19.6, y, 7, 7, p, "", fc="white", fs=10)
    arr(a, (17.1, y + 3.5), (19.6, y + 3.5)); arr(a, (26.6, y + 3.5), (30, 13.8), c=STEEL)
box(a, 30, 9.6, 8, 8.4, "$A$", "weighted\nsum", fc=NAVY, tc="white", fs=11, sf=8.5); arr(a, (38, 13.8), (40.5, 13.8))
box(a, 40.5, 9.6, 9, 8.4, r"$A\geq\tau$", "alert", fc=AMBER, ec=AMBER, fs=10.5, sf=9)
a.text(45, 5.6, "$\\tau$ set on\ncorrect videos", ha="center", va="center", fontsize=8.5, color=MUT)
save(f, "error_score")

# 6 preprocessing ------------------------------------------------------------
f, a = fig(8, 1.5)
T = [("Decode", "360p, 30 fps"), ("Sample", "1 frame / 2 s"), ("Resize", "224 x 224"), ("Normalize", "ImageNet stats"), ("Batch", "8 to 16 frames"), ("Encode", "ViT features")]
for i, (t, s) in enumerate(T):
    box(a, 1 + i * 13.2, 3, 11.2, 9, t, s, sf=7)
    if i:
        arr(a, (1 + i * 13.2 - 2, 7.5), (1 + i * 13.2, 7.5))
save(f, "preprocessing")
