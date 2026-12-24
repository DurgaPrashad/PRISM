"use client";
import { useState } from "react";

/** Small teaching demo of the task-graph rules used in lib/engine.ts, on a shortened recipe. */
const STEPS = ["Coat the cup with oil", "Pour the egg", "Stir the egg", "Microwave it", "Add salsa", "Cut the bread"];
const NEEDS: Record<number, number> = { 1: 0, 2: 1, 3: 2, 4: 3 };
const RIGHT = [0, 1, 2, 3, 4, 5];
const PRESET: [string, number[]][] = [["Correct order", RIGHT], ["Another correct order", [5, 0, 1, 2, 3, 4]], ["Swap two steps", [1, 0, 2, 3, 4, 5]], ["Skip a step", [0, 1, 3, 4, 5]], ["Repeat a step", [0, 1, 2, 3, 4, 4, 5]]];

export function check(order: number[]) {
  const rows = order.map((s, i) => {
    const before = order.slice(0, i), need = NEEDS[s];
    if (before.includes(s)) return { s, bad: "Repeated", why: "This step was already done." };
    if (need !== undefined && !before.includes(need)) return { s, bad: "Out of order", why: `“${STEPS[need]}” has to come first.` };
    return { s, bad: "", why: "" };
  });
  return { rows, missing: RIGHT.filter((s) => !order.includes(s)) };
}

export function Demo() {
  const [o, setO] = useState(PRESET[2][1]);
  const r = check(o), n = r.rows.filter((x) => x.bad).length + r.missing.length;
  const move = (i: number, d: number) => { const c = [...o]; [c[i], c[i + d]] = [c[i + d], c[i]]; setO(c); };
  const icon = "grid size-9 place-items-center rounded-md border border-white/25 hover:bg-white/15 disabled:opacity-25";
  return (
    <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
      <div>
        <div className="flex flex-wrap gap-2">{PRESET.map(([t, x]) => <button key={t} aria-pressed={String(x) === String(o)} onClick={() => setO(x)} className={`rounded-lg px-4 py-2 text-[15px] font-medium ${String(x) === String(o) ? "bg-white text-navy" : "border border-white/25 hover:bg-white/10"}`}>{t}</button>)}</div>
        <ol className="mt-5 space-y-2">{r.rows.map((x, i) => (
          <li key={i} className={`flex items-center gap-3 rounded-xl p-2.5 pl-4 ${x.bad ? "bg-amber text-navy" : "bg-white/10"}`}>
            <span className="w-6 font-display text-lg tabular-nums">{i + 1}</span>
            <span className="min-w-0 flex-1"><b className="font-medium">{STEPS[x.s]}</b>{x.bad && <span className="block text-[15px]">{x.bad}. {x.why}</span>}</span>
            <span className={`flex gap-1.5 ${x.bad ? "[&_button]:border-navy/40" : ""}`}>
              <button className={icon} disabled={!i} onClick={() => move(i, -1)} aria-label={`Move ${STEPS[x.s]} up`}>↑</button>
              <button className={icon} disabled={i === o.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${STEPS[x.s]} down`}>↓</button>
              <button className={icon} disabled={o.length < 2} onClick={() => setO(o.filter((_, j) => j !== i))} aria-label={`Remove ${STEPS[x.s]}`}>×</button>
            </span>
          </li>))}</ol>
      </div>
      <div className="self-start rounded-2xl bg-white p-6 text-[#14132A] lg:sticky lg:top-28" aria-live="polite">
        <p className="text-muted">What the AI says</p>
        <p className="mt-1 font-display text-3xl font-medium">{n ? `${n} thing${n > 1 ? "s" : ""} to check` : "Everything looks right"}</p>
        <ul className="mt-5 space-y-3">
          {r.rows.map((x, i) => x.bad && <li key={i} className="border-l-4 border-amber pl-4"><b className="font-medium">{x.bad}: {STEPS[x.s].toLowerCase()}</b><br />{x.why}</li>)}
          {r.missing.map((m) => <li key={m} className="border-l-4 border-amber pl-4"><b className="font-medium">Skipped: {STEPS[m].toLowerCase()}</b><br />This step never happened.</li>)}
          {!n && <li>Every step is there, and each one came after the step it needs. Cutting the bread can happen at any time, so moving it is not a mistake.</li>}
        </ul>
        <p className="mt-6 border-t border-line pt-4 text-[15px] text-muted">Shortened recipe for learning. In a real video the AI first has to recognize the steps, which is the hard part.</p>
      </div>
    </div>
  );
}
