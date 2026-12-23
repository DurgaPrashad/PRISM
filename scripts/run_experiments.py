"""All PRISM experiments. Usage: python scripts/run_experiments.py --feats DIR --name dinov2 --out results"""
import argparse
import itertools
import json
import os
import sys
import time

import numpy as np
import torch

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from prism.data import DT, EXEC, Corpus
from prism.decode import DecodeCfg, cgbf, log_softmax, segments
from prism.errors import conformal_threshold, ecdf, fit_prototypes, l2, proto_distance, symbolic
from prism.metrics import auprc, auroc, prf, seg_metrics
from prism.model import PrismHead, loss_fn


def train(C, ids, mu, sd, iters, seed, tasks=None):
    torch.manual_seed(seed)
    r = np.random.default_rng(seed)
    m = PrismHead(len(C.classes), len(C.tasks))
    opt = torch.optim.AdamW(m.parameters(), 1e-3, weight_decay=0.05)
    sch = torch.optim.lr_scheduler.OneCycleLR(opt, 2e-3, total_steps=iters, pct_start=0.1)
    X = {k: torch.tensor((C.rec[k]["x"] - mu) / sd, dtype=torch.float32) for k in ids}
    M = {k: torch.zeros(len(C.classes) + 1, dtype=torch.bool) for k in ids}
    for k in ids:
        M[k][C.local(k)] = True
    L = 192
    m.train()
    for it in range(iters):
        b = [[] for _ in range(7)]
        for k in r.choice(ids, 8):
            v, T = C.rec[k], len(C.rec[k]["y"])
            ix = np.clip(np.arange(0, T, r.uniform(0.75, 1.33)).astype(int), 0, T - 1)  # speed change
            x = X[k][ix][None]
            xc, tm = m.prepare(x)
            a = r.integers(0, max(1, len(ix) - L) + 1)
            w = np.clip(np.arange(a, a + L), 0, len(ix) - 1)
            nz = 0.1 * torch.randn(L, x.shape[-1])
            for q, z in zip(b, (x[0, w] + nz, xc[0, w] + nz, tm[0, w], torch.tensor(v["y"][ix][w]), torch.tensor(v["next"][ix][w]), torch.tensor(C.tasks.index(v["task"])), M[k])):
                q.append(z)
        x, xc, tm, y, nx, tk, mk = map(torch.stack, b)
        loss = loss_fn(m.core(x, xc, tm), y, nx, tk, mk)
        opt.zero_grad(); loss.backward()
        torch.nn.utils.clip_grad_norm_(m.parameters(), 1.0)
        opt.step(); sch.step()
    return m.eval()


@torch.no_grad()
def infer(C, m, mu, sd, ids):
    R = {}
    for k in ids:
        s, n, a, z = m(torch.tensor((C.rec[k]["x"] - mu) / sd, dtype=torch.float32)[None])
        c = C.local(k)
        R[k] = dict(lp=log_softmax(s[0].numpy()[:, c]), nx=log_softmax(n[0].numpy()[:, c]), z=z[0].numpy(),
                    task=a[0].softmax(-1).mean(0).numpy())
    return R


def terms(C, R, P, k, segs, rep):
    """Raw error terms for segments [(local label, a, b)] of recording k."""
    g = C.graphs[C.rec[k]["task"]]
    sym, _ = symbolic(g, [g.steps[c - 1] for c, _, _ in segs], rep)
    off, out = C.offset[C.rec[k]["task"]] - 1, []
    for (c, a, b), s in zip(segs, sym):
        q = R[k]["nx"][max(a - 1, 0)]
        out.append((-q[c], proto_distance(R[k]["z"][a:b], P, c + off), s["flag"], float(q[1:].argmax() + 1 != c)))
    return np.array(out).reshape(-1, 4)


def gtsegs(C, k):
    off = C.offset[C.rec[k]["task"]] - 1
    return [(c - off, a, b) for c, a, b, _ in C.rec[k]["seg"]]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--feats"); ap.add_argument("--name"); ap.add_argument("--out", default="results")
    ap.add_argument("--data", default="datasets"); ap.add_argument("--iters", type=int, default=500)
    ap.add_argument("--stride", type=int, default=1); ap.add_argument("--suffix", default="")
    ap.add_argument("--folds", type=int, default=5); ap.add_argument("--loro", type=int, default=1)
    A = ap.parse_args()
    os.makedirs(A.out, exist_ok=True)
    C = Corpus(A.data, lambda k: np.load(f"{A.feats}/{k}{A.suffix}.npy")[:: A.stride].astype(np.float32))
    F, dev, test = C.folds()
    allx = np.concatenate([C.rec[k]["x"] for f in F for k in f])
    mu, sd = allx.mean(0), allx.std(0) + 1e-6
    rep = {t: set() for t in C.tasks}
    res = {"name": A.name, "folds": [], "dev": dev, "test": test, "normal_folds": F,
           "frames": int(sum(len(v["y"]) for v in C.rec.values()))}
    t0 = time.time()
    for f in range(A.folds):
        te_n, cal = F[f], F[(f + 1) % 5]
        tr = [k for i in range(5) if i not in (f, (f + 1) % 5) for k in F[i]]
        for t in C.tasks:  # steps repeated by normal training executions are legal repeats
            rep[t] = set()
            for k in tr:
                if C.rec[k]["task"] == t:
                    q = [C.graphs[t].steps[c - 1] for c, _, _ in gtsegs(C, k)]
                    rep[t] |= {s for s in q if q.count(s) > 1}
        m = train(C, tr, mu, sd, A.iters, f)
        R = infer(C, m, mu, sd, tr + cal + te_n + dev + test)
        G = {k: np.where(C.rec[k]["y"] > 0, C.rec[k]["y"] - C.offset[C.rec[k]["task"]] + 1, 0) for k in R}
        gr = lambda k: C.graphs[C.rec[k]["task"]]
        dec = lambda k, cfg, i=0: cgbf(R[k]["lp"], gr(k), cfg, rep[C.rec[k]["task"]])[i]
        # decoder hyper-parameters on calibration normals + development error videos
        V = cal + dev
        best = max(((lambda s: s["acc"] + s["f1_50"])(seg_metrics([dec(k, DecodeCfg(a, b, b)) for k in V], [G[k] for k in V])), a, b)
                   for a in (3., 6., 10., 15.) for b in (0., 3., 8.))
        cfg = DecodeCfg(best[1], best[2], best[2])
        fr = {"kappa": cfg.kappa, "rho": cfg.rho_o, "seg": {}, "n_train": len(tr)}
        for nm, S in (("normal", te_n), ("error", test), ("all", te_n + test)):
            g = [G[k] for k in S]
            fr["seg"][nm] = {
                "argmax": seg_metrics([R[k]["lp"].argmax(1) for k in S], g),
                "no_graph": seg_metrics([dec(k, DecodeCfg(cfg.kappa, 0, 0, use_graph=False)) for k in S], g),
                "hard_graph": seg_metrics([dec(k, DecodeCfg(cfg.kappa, 1e3, 1e3)) for k in S], g),
                "prism_online": seg_metrics([dec(k, cfg) for k in S], g),
                "prism_final": seg_metrics([dec(k, cfg, 1) for k in S], g)}
        ev = te_n + test
        fr["activity_acc"] = float(np.mean([C.tasks[R[k]["task"].argmax()] == C.rec[k]["task"] for k in ev]))
        hit = [R[k]["nx"][max(a - 1, 0)][1:].argmax() + 1 == c for k in te_n for c, a, b in gtsegs(C, k)]
        fr["next_step_acc_normal"] = float(np.mean(hit))
        P = fit_prototypes([R[k]["z"] for k in tr], [C.rec[k]["y"] for k in tr], len(C.classes))

        def table(S, oracle=True):
            rows, lab, own = [], [], []
            for k in S:
                sg = gtsegs(C, k) if oracle else [s for s in segments(dec(k, cfg, 1), 3)]
                if not sg:
                    continue
                rows.append(terms(C, R, P, k, sg, rep[C.rec[k]["task"]])); own += [k] * len(sg)
                lab += [q[3] for q in C.rec[k]["seg"]] if oracle else sg
            return np.concatenate(rows), lab, own

        Tc, _, _ = table(cal); med = np.nanmedian(Tc, 0)
        fill = lambda M: np.where(np.isnan(M), med, M)
        Tc = fill(Tc)
        phi = lambda M: np.c_[ecdf(Tc[:, 0], M[:, 0]), ecdf(Tc[:, 1], M[:, 1]), M[:, 2]]
        Td, Ld, _ = table(dev); Td = fill(Td)
        is_err = lambda L: np.array([bool(x - {"Missing Step"}) for x in L])
        Yd = np.r_[is_err(Ld), np.zeros(len(Tc), bool)]; Pd = np.r_[phi(Td), phi(Tc)]
        W = [np.array(w) / 10 for w in itertools.product(range(11), repeat=3) if sum(w) == 10]
        lam = max(W, key=lambda w: auroc(Yd, Pd @ w))
        fr["lambda"] = lam.tolist()
        Te, Le, own = table(ev); Te = fill(Te); Pe = phi(Te); Ye = is_err(Le)
        nor = np.array([k in te_n for k in own])
        ex, od = np.array([bool(x & EXEC) for x in Le]), np.array(["Order Error" in x for x in Le])
        scores = {"sequence": Pe[:, 0], "prototype": Pe[:, 1], "transition": Pe[:, 2], "prism": Pe @ lam,
                  "seq+proto": Pe @ (np.r_[lam[:2], 0] if lam[:2].sum() else [.5, .5, 0]), "uniform": Pe.mean(1),
                  "prego_style": Te[:, 3], "no_transition_no_seq": Pe[:, 1]}
        fr["det"] = {n: {"auroc": auroc(Ye, s), "auprc": auprc(Ye, s), "auroc_exec": auroc(ex[~od | ex], s[~od | ex]),
                         "auroc_order": auroc(od[~ex | od], s[~ex | od])} for n, s in scores.items()}
        fr["base_rate"] = float(Ye.mean()); fr["n_seg"] = len(Ye); fr["n_err"] = int(Ye.sum())
        fr["conformal"] = {}
        sc = phi(Tc) @ lam
        for al in (0.05, 0.1, 0.2, 0.3):
            tau = conformal_threshold(sc, al); a = scores["prism"] >= tau
            p, r_, f1 = prf((a & Ye).sum(), (a & ~Ye).sum(), (~a & Ye).sum())
            fr["conformal"][str(al)] = dict(tau=tau, p=p, r=r_, f1=f1, fpr_normal=float(a[nor].mean()))
        for n, a in (("always", np.ones(len(Ye), bool)), ("prego_style", Te[:, 3] > 0), ("graph_only", Pe[:, 2] > 0)):
            p, r_, f1 = prf((a & Ye).sum(), (a & ~Ye).sum(), (~a & Ye).sum())
            fr["conformal"][n] = dict(p=p, r=r_, f1=f1, fpr_normal=float(a[nor].mean()))
        # EgoPED-style: per-step mean + gamma*std threshold on prototype distance, gamma tuned on dev
        def zsc(S):
            M, L, o = table(S); cl = [c + C.offset[C.rec[k]["task"]] for k in dict.fromkeys(o) for c, _, _ in gtsegs(C, k)]
            return fill(M)[:, 1], np.array(cl), is_err(L)
        dc, cc, _ = zsc(cal); g0, g1 = dc.mean(), dc.std()
        st = {c: ((dc[cc == c].sum() + 2 * g0) / ((cc == c).sum() + 2), g1) for c in set(cc)}
        zz = lambda d, c: np.array([(x - st.get(i, (g0, g1))[0]) / g1 for x, i in zip(d, c)])
        d1, c1, y1 = zsc(dev); d2, c2, y2 = zsc(ev); z1, z2 = zz(d1, c1), zz(d2, c2)
        gam = max(np.arange(-2, 2.01, .1), key=lambda q: prf(((z1 >= q) & y1).sum(), ((z1 >= q) & ~y1).sum(), ((z1 < q) & y1).sum())[2])
        a = z2 >= gam; p, r_, f1 = prf((a & y2).sum(), (a & ~y2).sum(), (~a & y2).sum())
        fr["conformal"]["egoped_style"] = dict(p=p, r=r_, f1=f1, fpr_normal=float(a[nor].mean()), gamma=float(gam))
        fr["det"]["egoped_style"] = {"auroc": auroc(y2, z2), "auprc": auprc(y2, z2),
                                     "auroc_exec": auroc(ex[~od | ex], z2[~od | ex]), "auroc_order": auroc(od[~ex | od], z2[~ex | od])}
        # end to end: predicted segmentation, frame-level error score
        Tp, Lp, op = table(ev, False); Sp = phi(fill(Tp)) @ lam
        Tcp, _, _ = table(cal, False); taup = conformal_threshold(phi(fill(Tcp)) @ lam, 0.2)
        fs = {k: np.zeros(len(G[k])) for k in ev}; fy = {k: np.zeros(len(G[k]), bool) for k in ev}
        for s, (c, a, b), k in zip(Sp, Lp, op):
            fs[k][a:b] = s
        for k in ev:
            for c, a, b, tg in C.rec[k]["seg"]:
                fy[k][a:b] = bool(tg - {"Missing Step"})
        y, s = np.concatenate([fy[k] for k in ev]), np.concatenate([fs[k] for k in ev])
        p, r_, f1 = prf((y & (s >= taup)).sum(), (~y & (s >= taup)).sum(), (y & (s < taup)).sum())
        fr["e2e"] = dict(auroc=auroc(y, s), auprc=auprc(y, s), base=float(y.mean()), p=p, r=r_, f1=f1, tau=taup)
        # omission and order events
        om, oo = np.zeros(3, int), np.zeros(3, int)
        for k in ev:
            g = gr(k); q = [g.steps[c - 1] for c, _, _ in gtsegs(C, k)]
            h = [g.steps[c - 1] for c, _, _ in segments(dec(k, cfg, 1), 3)]
            a, b = set(g.steps) - set(h), set(g.steps) - set(q)
            om += [len(a & b), len(a - b), len(b - a)]
            v = lambda q: {e for e, x in zip(q, symbolic(g, q, rep[C.rec[k]["task"]])[0]) if x["flag"]}
            a, b = v(h), v(q)
            oo += [len(a & b), len(a - b), len(b - a)]
        fr["omission"], fr["order"] = prf(*om), prf(*oo)
        res["folds"].append(fr)
        print(A.name, f, round(time.time() - t0), json.dumps({"seg": {k: {a: round(b, 1) for a, b in v.items()} for k, v in fr["seg"]["all"].items()},
              "lam": fr["lambda"], "cfg": [cfg.kappa, cfg.rho_o], "auroc": {k: round(v["auroc"], 3) for k, v in fr["det"].items()},
              "e2e": round(fr["e2e"]["auroc"], 3), "act": fr["activity_acc"], "nxt": round(fr["next_step_acc_normal"], 3), "om": np.round(fr["omission"], 2).tolist(), "oo": np.round(fr["order"], 2).tolist()}), flush=True)
        if f == 0:
            torch.save({"cfg": m.cfg, "sd": m.state_dict(), "mu": mu, "sdv": sd, "protos": P, "lam": lam, "cal": Tc[:, :2],
                        "cal_score": phi(fill(Tcp)) @ lam, "tau": taup, "rep": {t: sorted(v) for t, v in rep.items()}, "dec": vars(cfg),
                        "classes": C.classes}, f"{A.out}/{A.name}_fold0.pt")
    if A.loro:  # leave one recipe out: no gradient step ever sees the held-out recipe
        res["loro"] = {}
        tr = [k for f in F[2:] for k in f]
        for t in C.tasks:
            m = train(C, [k for k in tr if C.rec[k]["task"] != t], mu, sd, A.iters, 0)
            sup = [k for k in tr if C.rec[k]["task"] == t]; q = [k for k in F[0] + test if C.rec[k]["task"] == t]
            R = infer(C, m, mu, sd, sup + q); S = len(C.graphs[t].steps); g = [np.where(C.rec[k]["y"] > 0, C.rec[k]["y"] - C.offset[t] + 1, 0) for k in q]
            o = {"n_support": len(sup)}
            for nm, emb in (("raw_vit", lambda k: l2((C.rec[k]["x"] - mu) / sd)), ("prism_z", lambda k: l2(R[k]["z"]))):
                Z = np.concatenate([emb(k) for k in sup]); Y = np.concatenate([np.where(C.rec[k]["y"] > 0, C.rec[k]["y"] - C.offset[t] + 1, 0) for k in sup])
                M = l2(np.stack([Z[Y == c].mean(0) if (Y == c).any() else np.zeros(Z.shape[1]) for c in range(S + 1)]))
                lp = [log_softmax(emb(k) @ M.T * 10) for k in q]
                o[nm] = seg_metrics([x.argmax(1) for x in lp], g)
                o[nm + "+graph"] = seg_metrics([cgbf(x, C.graphs[t], DecodeCfg(6., 3., 3.))[0] for x in lp], g)
            o["majority"] = 100 * max(np.bincount(np.concatenate(g))) / sum(map(len, g))
            res["loro"][t] = o
            print("LORO", t, {k: (round(v["acc"], 1) if isinstance(v, dict) else round(v, 1)) for k, v in o.items()}, flush=True)
    json.dump(res, open(f"{A.out}/{A.name}.json", "w"), default=float)


if __name__ == "__main__":
    main()
