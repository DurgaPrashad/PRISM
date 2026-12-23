// PRISM reasoning engine. Mirrors prism/decode.py, prism/errors.py and prism/engine.py.
import type { Analysis, Graph, ModelInfo, Segment } from "./types.ts";

export const DT = 2;

export function logSoftmax(x: number[]): number[] {
  const m = Math.max(...x);
  const s = Math.log(x.reduce((a, v) => a + Math.exp(v - m), 0));
  return x.map((v) => v - m - s);
}

type Link = { t: number; c: number; prev: Link } | null;
type Hyp = { c: number; last: number; done: number; sc: number; link: Link };

/** Causal graph-constrained beam filter. logp[t][0] = background, logp[t][i] = i-th step of the recipe. */
export function cgbf(logp: number[][], g: Graph, cfg: ModelInfo["decode"]) {
  const C = logp[0]?.length ?? 0;
  const pred = [0, ...g.pred.map((p) => p.reduce((m, q) => m | (1 << (q + 1)), 0))];
  const rep = new Set(g.repeatable.map((r) => r + 1));
  let hyp: Hyp[] = [{ c: 0, last: 0, done: 0, sc: 0, link: null }];
  const online: number[] = [];
  logp.forEach((e, t) => {
    const cand = Array.from({ length: C - 1 }, (_, i) => i + 1).sort((a, b) => e[b] - e[a] || a - b).slice(0, cfg.topk);
    const next = new Map<string, Hyp>();
    const push = (c: number, last: number, done: number, sc: number, link: Link) => {
      const k = `${c},${last},${done}`;
      const o = next.get(k);
      if (!o || sc > o.sc) next.set(k, { c, last, done, sc, link });
    };
    for (const h of hyp) {
      push(h.c, h.last, h.done, h.sc + e[h.c], h.link);
      if (h.c !== 0) push(0, h.last, h.done, h.sc + e[0] - cfg.kappa, { t, c: 0, prev: h.link });
      for (const j of cand) {
        if (j === h.c) continue;
        let pen = cfg.kappa;
        if (j !== h.last) {
          if (pred[j] & ~h.done) pen += cfg.rho_o;
          if ((h.done >> j) & 1 && !rep.has(j)) pen += cfg.rho_r;
        }
        push(j, j, h.done | (1 << j), h.sc + e[j] - pen, { t, c: j, prev: h.link });
      }
    }
    hyp = [...next.values()].sort((a, b) => b.sc - a.sc).slice(0, cfg.beam);
    online.push(hyp[0].c);
  });
  const final = new Array<number>(logp.length).fill(0);
  let end = logp.length;
  for (let l = hyp[0].link; l; l = l.prev) {
    final.fill(l.c, l.t, end);
    end = l.t;
  }
  return { online, final };
}

export function runs(lab: number[], min = 3) {
  const out: { label: number; start: number; end: number }[] = [];
  for (let i = 0; i < lab.length; ) {
    let j = i;
    while (j < lab.length && lab[j] === lab[i]) j++;
    if (lab[i] !== 0 && j - i >= min) out.push({ label: lab[i], start: i, end: j });
    i = j;
  }
  return out;
}

const norm = (v: number[]) => {
  const n = Math.hypot(...v) + 1e-8;
  return v.map((x) => x / n);
};
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

export function ecdf(sorted: number[], x: number) {
  let lo = 0, hi = sorted.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (sorted[m] <= x) lo = m + 1; else hi = m;
  }
  return lo / (sorted.length + 1);
}

export function protoDistance(z: number[][], protos: number[][] | undefined): number | null {
  if (!protos) return null;
  const d = z.map((v) => { const n = norm(v); return 1 - Math.max(...protos.map((p) => dot(n, p))); }).sort((a, b) => a - b);
  const h = d.slice(Math.floor(d.length / 2));
  return h.reduce((a, b) => a + b, 0) / h.length;
}

export const clean = (s: string) => {
  const m = s.match(/^\s*[A-Za-z]+\s*-\s*(.+)$/s);
  const t = (m ? m[1] : s).trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const short = (s: string, n = 70) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

export function explain(s: Omit<Segment, "explanation" | "category">): { category: string; explanation: string } {
  const why: string[] = [];
  let category = "Acceptable";
  if (s.unmet.length) { category = "Out of order"; why.push(`it needs "${short(s.unmet[0])}" first, and that step was not seen before this moment`); }
  else if (s.late) { category = "Out of order"; why.push("a later step that depends on it had already been carried out"); }
  else if (s.repeat) { category = "Repeated step"; why.push("it was already completed, and normal executions of this recipe do it once"); }
  const pp = Math.round(s.terms.prototype * 100), sp = Math.round(s.terms.sequence * 100);
  if (s.alarm && category === "Acceptable") category = s.terms.prototype >= s.terms.sequence ? "Execution deviation" : "Unexpected step";
  if (s.terms.prototype >= 0.9) why.push(`its appearance is further from the learned normal execution than ${pp}% of normal steps`);
  if (s.terms.sequence >= 0.9 && s.expectedLabel !== s.label) why.push(`the model expected "${short(s.expected)}" at this point`);
  if (!s.alarm && category === "Acceptable") return { category, explanation: `Consistent with normal executions: appearance deviation is at the ${pp}th percentile and next-step surprise at the ${sp}th percentile of normal steps.` };
  if (!why.length) why.push(`the combined score ${s.score.toFixed(2)} passed the calibrated limit`);
  return { category, explanation: `"${short(s.name)}" was flagged because ${why.join("; and ")}.` };
}

/** step, next: raw logits over all classes; z: embeddings; task: activity logits. */
export function analyse(info: ModelInfo, taskName: string, step: number[][], next: number[][], z: number[][], task: number[][], source: string): Analysis {
  const g = info.graphs.find((q) => q.task === taskName)!;
  const S = g.steps.length;
  const pick = (r: number[]) => [r[0], ...r.slice(g.offset, g.offset + S)];
  const lp = step.map((r) => logSoftmax(pick(r)));
  const nx = next.map((r) => logSoftmax(pick(r)));
  const { online, final } = cgbf(lp, g, info.decode);
  const done = new Set<number>();
  const succ = g.steps.map((_, i) => g.pred.flatMap((p, j) => (p.includes(i) ? [j] : [])));
  const names = g.desc.map(clean);
  const segs: Segment[] = runs(final).map((r) => {
    const i = r.label - 1;
    const unmet = g.pred[i].filter((p) => !done.has(p));
    const late = !done.has(i) && succ[i].some((c) => done.has(c));
    const repeat = done.has(i) && !g.repeatable.includes(i);
    done.add(i);
    const q = nx[Math.max(r.start - 1, 0)];
    let e = 1;
    for (let c = 2; c <= S; c++) if (q[c] > q[e]) e = c;
    const pd = protoDistance(z.slice(r.start, r.end), info.protos[String(g.offset + i)]);
    const terms = {
      sequence: ecdf(info.calSeq, -q[r.label]),
      prototype: pd === null ? 0.5 : ecdf(info.calProto, pd),
      transition: unmet.length || late || repeat ? 1 : 0,
    };
    const score = info.lambda[0] * terms.sequence + info.lambda[1] * terms.prototype + info.lambda[2] * terms.transition;
    let conf = 0;
    for (let t = r.start; t < r.end; t++) conf += Math.exp(lp[t][r.label]);
    const base = {
      ...r, name: names[i], confidence: conf / (r.end - r.start), expected: names[e - 1], expectedLabel: e, terms, score,
      alarm: score >= info.tau || terms.transition === 1, unmet: unmet.map((p) => names[p]), late, repeat,
    };
    return { ...base, ...explain(base) };
  });
  const act = task.length ? task[0].map((_, i) => {
    let s = 0;
    for (const r of task) s += Math.exp(logSoftmax(r)[i]);
    return { task: info.graphs[i].task, p: s / task.length };
  }).sort((a, b) => b.p - a.p) : [];
  const lastNx = nx.at(-1);
  return {
    task: taskName, dt: DT, frames: step.length, online, final, conf: final.map((c, t) => Math.exp(lp[t][c])), segments: segs,
    missing: names.filter((_, i) => !done.has(i)), activity: act,
    next: lastNx ? names.map((name, i) => ({ name, p: Math.exp(lastNx[i + 1]) })).sort((a, b) => b.p - a.p).slice(0, 3) : [],
    tau: info.tau, source,
  };
}

/** Region evidence: cosine between each ViT patch token and the learned direction of a step. */
export function evidence(info: ModelInfo, cls: number, patches: Float32Array): number[] {
  const d = info.dirs[String(cls)];
  if (!d) return [];
  const n = d.length, w = norm(d), out: number[] = [];
  for (let p = 0; p < patches.length / n; p++) {
    let s = 0, q = 0;
    for (let i = 0; i < n; i++) { const v = (patches[p * n + i] - info.patchMu[i]) / info.patchSd[i]; s += v * w[i]; q += v * v; }
    out.push(s / Math.sqrt(q + 1e-8));
  }
  return out;
}
