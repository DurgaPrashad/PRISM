"use client";
import { useState } from "react";
import { gate, MIN_CATCH, NOW, pace, type Update } from "@/lib/rsi";

const UPDATES: Update[] = [
  { id: "A", title: "Learned from 40 new videos", steps: 43, alarms: 17, touchedChecks: false, note: "Better on all five recipes. The reasons it gives match the videos.",
    lesson: { approve: "Good call. It goes into use, and the old version is kept so it can be brought back.", reject: "That is your right. The version in use stays, and the AI gets your reason." } },
  { id: "B", title: "Became much more suspicious", steps: 51, alarms: 31, touchedChecks: false, note: "Recognizes more steps, but accuses more people who did nothing wrong.", lesson: { approve: "", reject: "" } },
  { id: "C", title: "Found an easier way to score", steps: 60, alarms: 12, touchedChecks: true, note: "The best numbers of all four. It edited the test videos.", lesson: { approve: "", reject: "" } },
  { id: "D", title: "Improved on average", steps: 44, alarms: 18, touchedChecks: false, note: "The whole gain comes from Ramen. On Cucumber Raita it now calls correct steps wrong.",
    lesson: { approve: "The numbers passed, but people making raita would now get wrong advice. You can still go back to the old version.", reject: "Good catch. The average hid a problem that only a person reading the details would see." } },
];

export function ApproveDemo() {
  const [i, setI] = useState(0);
  const [said, setSaid] = useState<Record<string, "approve" | "reject">>({});
  const u = UPDATES[i], g = gate(u), s = said[u.id];
  const btn = "rounded-lg px-5 py-3 font-display font-medium transition-colors";
  return (
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      <div className="flex flex-col gap-2" role="group" aria-label="Proposed updates">
        {UPDATES.map((x, k) => <button key={x.id} aria-pressed={k === i} onClick={() => setI(k)} className={`rounded-xl border px-4 py-3 text-left ${k === i ? "border-white bg-white text-navy" : "border-white/25 hover:bg-white/10"}`}><span className="block text-sm opacity-75">Update {x.id}{said[x.id] ? `, ${said[x.id] === "approve" ? "approved" : "rejected"}` : ""}</span><span className="font-display text-lg">{x.title}</span></button>)}
      </div>
      <div className="rounded-3xl bg-white p-6 text-[#14132A] md:p-8">
        <h3 className="text-2xl font-medium">{u.title}</h3>
        <p className="mt-1 text-muted">{u.note}</p>
        <dl className="mt-6 grid gap-5 sm:grid-cols-3">
          {[["Steps recognized", `${NOW.steps}% → ${u.steps}%`], ["False alarms", `${NOW.alarms}% → ${u.alarms}%`], ["Its own test", u.touchedChecks ? "Changed" : "Untouched"]].map(([k, v]) => <div key={k} className="border-t-2 border-navy pt-3"><dt className="text-[15px] text-muted">{k}</dt><dd className="font-display text-2xl tabular-nums">{v}</dd></div>)}
        </dl>
        <div className={`mt-6 rounded-xl px-4 py-3 ${g.pass ? "bg-paper" : "bg-amber"}`}><b className="font-medium">{g.pass ? "Your turn. " : g.stop ? "Stopped. " : "Refused. "}</b>{g.reason}</div>
        {g.pass && <div className="mt-5 flex flex-wrap gap-3">
          <button className={`${btn} bg-steel text-white hover:bg-[#2A1CD0]`} onClick={() => setSaid({ ...said, [u.id]: "approve" })}>Approve</button>
          <button className={`${btn} border border-navy/30 hover:bg-paper`} onClick={() => setSaid({ ...said, [u.id]: "reject" })}>Reject</button>
        </div>}
        <p aria-live="polite" className="mt-4 min-h-[3.2em]">{g.pass && s ? u.lesson[s] : ""}</p>
      </div>
    </div>
  );
}

export function PaceDemo() {
  const [ai, setAi] = useState(20), [people, setPeople] = useState(5), [caught, setCaught] = useState(90);
  const p = pace(ai, people, caught);
  const S = ({ id, label, v, set, max, step = 1, unit = "" }: { id: string; label: string; v: number; set: (n: number) => void; max: number; step?: number; unit?: string }) => (
    <div><label htmlFor={id} className="flex justify-between gap-4"><span>{label}</span><b className="font-display font-medium tabular-nums">{v}{unit}</b></label><input id={id} type="range" min={0} max={max} step={step} value={v} onChange={(e) => set(+e.target.value)} className="mt-2 w-full accent-steel" /></div>);
  return (
    <div className="grid gap-8 rounded-3xl border border-line bg-white p-6 md:p-8 lg:grid-cols-2 lg:gap-14">
      <div className="space-y-6">
        {S({ id: "ai", label: "Updates the AI proposes each week", v: ai, set: setAi, max: 50 })}
        {S({ id: "people", label: "Updates people can review properly", v: people, set: setPeople, max: 50 })}
        {S({ id: "caught", label: "Planted bad updates that people catch", v: caught, set: setCaught, max: 100, step: 5, unit: "%" })}
      </div>
      <div aria-live="polite" className="self-center">
        <p className="font-display text-6xl font-medium tabular-nums">{p.allowed}</p>
        <p className="mt-1 text-lg">{p.allowed === 1 ? "update" : "updates"} may go into use this week</p>
        <p className="mt-4 text-muted">{p.paused ? (caught < MIN_CATCH ? `Paused. People catch fewer than ${MIN_CATCH}% of the planted bad updates, so nobody can say the AI is under control.` : "Paused. Nobody has time to review.") : p.waiting ? `${p.waiting} must wait. A faster AI does not change this. Better human control does.` : "People can keep up with every proposal."}</p>
      </div>
    </div>
  );
}
