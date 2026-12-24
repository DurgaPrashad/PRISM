"use client";
import { clock, useStore } from "@/components/store";
import { Empty, isErr, Terms } from "@/components/timeline";
import { Card, Page, ReportTabs } from "@/components/ui";

const GROUPS = ["Out of order", "Repeated step", "Wrong action"];
export default function Errors() {
  const { analysis: a } = useStore();
  const bad = a?.segments.filter(isErr) ?? [];
  return (
    <Page title="Mistakes report" lead="Every flagged step with its time and reason, and the steps the AI never saw.">
      <ReportTabs />
      {!a ? <Empty what="the detected errors" /> : <div className="mt-8 space-y-6">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-4">
          {[...GROUPS.map((g) => [g, bad.filter((s) => s.category === g).length] as const), ["Possibly skipped", a.missing.length] as const].map(([g, n]) => <div key={g} className="bg-white p-4"><dt className="text-sm text-muted">{g}</dt><dd className="font-display text-4xl font-medium tabular-nums">{n}</dd></div>)}
        </dl>
        {bad.map((s, i) => <Card key={i}><div className="grid gap-6 md:grid-cols-[1fr_300px]"><div><p className="text-sm text-muted">{clock(s.start * a.dt)}–{clock(s.end * a.dt)}, {s.category}</p><h2 className="mt-1 font-semibold">{s.name}</h2><p className="mt-2">{s.explanation}</p><p className="mt-2 text-sm text-muted">Anomaly score {s.score.toFixed(2)}, limit {a.tau.toFixed(2)}. Order rules raise an alert on their own.</p></div><Terms s={s} /></div></Card>)}
        <Card title="Possibly skipped steps">{a.missing.length ? <><p className="mb-2 text-muted">Not recognized anywhere in the video. In our tests most of these had been carried out but were missed by the model, so check them first.</p><ul className="list-disc pl-5">{a.missing.map((m) => <li key={m}>{m}</li>)}</ul></> : <p className="text-muted">Every step of the recipe was seen.</p>}</Card>
        <p className="text-sm text-muted">Flags are suggestions for a person to check. Measured accuracy is on the Research page.</p>
      </div>}
    </Page>
  );
}
