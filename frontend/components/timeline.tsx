"use client";
import type { Analysis } from "@/lib/types";
import { clock } from "./store";

export const isErr = (s: Analysis["segments"][number]) => s.category !== "Acceptable";

/** One row per executed step, on a shared time axis. Amber = flagged. */
export function Timeline({ a, sel, onSel, now }: { a: Analysis; sel?: number; onSel?: (i: number) => void; now?: number }) {
  const T = a.frames * a.dt;
  return (
    <div>
      <ol className="space-y-1">
        {a.segments.map((s, i) => (
          <li key={i}>
            <button onClick={() => onSel?.(i)} aria-pressed={sel === i} className={`grid w-full grid-cols-[minmax(0,1fr)] items-center gap-x-4 rounded px-2 py-1.5 text-left md:grid-cols-[minmax(0,320px)_minmax(0,1fr)_92px] ${sel === i ? "bg-slate-100" : "hover:bg-slate-50"}`}>
              <span className="truncate text-[15px]" title={s.name}>{s.name}</span>
              <span className="relative my-1 h-5 rounded-md bg-paper">
                <span className={`absolute inset-y-0 rounded-md ${isErr(s) ? "bg-amber" : "bg-steel"}`} style={{ left: `${(s.start / a.frames) * 100}%`, width: `${Math.max(((s.end - s.start) / a.frames) * 100, 0.8)}%` }} />
                {now !== undefined && <span className="absolute inset-y-[-3px] w-px bg-navy" style={{ left: `${Math.min((now / T) * 100, 100)}%` }} />}
              </span>
              <span className="text-sm tabular-nums text-muted">{clock(s.start * a.dt)}–{clock(s.end * a.dt)}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-3 flex gap-5 text-sm text-muted">
        <span><i className="mr-1.5 inline-block h-2.5 w-4 rounded-sm bg-steel" />Acceptable</span>
        <span><i className="mr-1.5 inline-block h-2.5 w-4 rounded-sm bg-amber" />Flagged</span>
      </p>
    </div>
  );
}

export function Line({ data, max = 1, thr, label }: { data: number[]; max?: number; thr?: number; label: string }) {
  const W = 800, H = 140, n = Math.max(data.length - 1, 1);
  const y = (v: number) => H - 18 - (v / max) * (H - 30);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label}>
      {[0, 0.5, 1].map((v) => <g key={v}><line x1="34" x2={W} y1={y(v * max)} y2={y(v * max)} stroke="#E2E7EE" /><text x="0" y={y(v * max) + 4} fontSize="12" fill="#55637A">{(v * max).toFixed(1)}</text></g>)}
      {thr !== undefined && <line x1="34" x2={W} y1={y(thr)} y2={y(thr)} stroke="#B87410" strokeDasharray="6 4" />}
      <polyline fill="none" stroke="#3A2BF0" strokeWidth="2" points={data.map((v, i) => `${34 + (i / n) * (W - 34)},${y(v)}`).join(" ")} />
    </svg>
  );
}

export function Terms({ s, lambda }: { s: Analysis["segments"][number]; lambda?: number[] }) {
  const R: [string, number][] = [["Next-step surprise", s.terms.sequence], ["Deviation from normal look", s.terms.prototype], ["Order violation", s.terms.transition]];
  return (
    <dl className="space-y-2.5">
      {R.map(([n, v], i) => (
        <div key={n}>
          <div className="flex justify-between text-sm"><dt>{n}{lambda && <span className="text-muted"> (weight {lambda[i].toFixed(1)})</span>}</dt><dd className="tabular-nums">{v.toFixed(2)}</dd></div>
          <div className="mt-1 h-2 rounded-sm bg-slate-100"><div className="h-2 rounded-sm bg-steel" style={{ width: `${v * 100}%` }} /></div>
        </div>
      ))}
    </dl>
  );
}
export const Empty = ({ what }: { what: string }) => (
  <div className="mt-10 rounded-2xl border border-line bg-white p-8">
    <p className="text-lg font-medium">No video has been analyzed yet.</p>
    <p className="mt-1 text-muted">Check a video, or open an example, and {what} will appear here.</p>
    <a href="/analyze" className="mt-5 inline-flex rounded-md bg-steel px-5 py-2.5 font-medium text-white">Check a video</a>
  </div>
);
