"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { clock, useStore } from "@/components/store";
import { isErr, Terms, Timeline } from "@/components/timeline";
import { badFile, Drop } from "@/components/drop";
import { Card, Page, ReportTabs, Table } from "@/components/ui";
import { Btn } from "@/lib/site";
import type { Analysis } from "@/lib/types";

const DT = 2;
type Sample = { id: string; task: string; url: string; note: string; result: string };

export default function Analyze() {
  const { analysis: a, setAnalysis, video, setVideo, worker, live, setLive } = useStore();
  const [tasks, setTasks] = useState<string[]>([]);
  const [task, setTask] = useState("");
  const [samples, setSamples] = useState<Sample[]>([]);
  const [lambda, setLambda] = useState<number[]>();
  const [status, setStatus] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState(0);
  const [sel, setSel] = useState<number>();
  const [now, setNow] = useState(0);
  const [heat, setHeat] = useState<{ frame: number; map: number[] } | null>(null);
  const v = useRef<HTMLVideoElement>(null), stop = useRef(false), cam = useRef<MediaStream | null>(null);
  const waiters = useRef<{ type: string; ok: (d: any) => void; no: (e: Error) => void }[]>([]);

  useEffect(() => {
    fetch("/data/model.json").then((r) => r.json()).then((m) => { setTasks(m.graphs.map((g: any) => g.task)); setTask((t) => t || m.graphs[0].task); setLambda(m.lambda); }).catch(() => setErr("The model description could not be loaded."));
    fetch("/data/samples.json").then((r) => r.json()).then((L: Sample[]) => { setSamples(L); const q = new URLSearchParams(location.search).get("example"), x = L.find((s) => s.id === q); if (x) example(x); }).catch(() => {});
    return () => { stop.current = true; cam.current?.getTracks().forEach((t) => t.stop()); };
  }, []);

  const ask = useCallback((msg: any, type: string, transfer: Transferable[] = []) => new Promise<any>((ok, no) => {
    waiters.current.push({ type, ok, no });
    worker.current!.postMessage(msg, transfer);
  }), [worker]);

  const boot = useCallback(async () => {
    if (!worker.current) {
      worker.current = new Worker(new URL("../../lib/worker.ts", import.meta.url), { type: "module" });
    }
    worker.current.onmessage = (e) => {
      const d = e.data;
      if (d.type === "progress") { setStatus(`Getting the AI ready (24 MB, first time only): ${Math.round(d.p * 100)}%`); return; }
      if (d.type === "analysis") setAnalysis(d.a);
      if (d.type === "error") { waiters.current.splice(0).forEach((w) => w.no(new Error(d.message))); return; }
      const i = waiters.current.findIndex((w) => w.type === d.type);
      if (i >= 0) waiters.current.splice(i, 1)[0].ok(d);
    };
    worker.current.onerror = (e) => waiters.current.splice(0).forEach((w) => w.no(new Error(e.message || "The inference worker stopped")));
    if (!(worker.current as any).ready) { setStatus("Starting the AI"); await ask({ type: "init", origin: location.origin }, "ready"); (worker.current as any).ready = true; }
  }, [ask, setAnalysis, worker]);

  const grab = () => {
    const c = document.createElement("canvas"); c.width = c.height = 224;
    const x = c.getContext("2d", { willReadFrequently: true })!;
    x.imageSmoothingQuality = "high"; x.drawImage(v.current!, 0, 0, 224, 224);
    return x.getImageData(0, 0, 224, 224).data;
  };
  const seek = (t: number) => new Promise<void>((ok, no) => {
    const e = v.current!, to = setTimeout(() => no(new Error("The video could not be read at " + clock(t))), 20000);
    e.addEventListener("seeked", () => { clearTimeout(to); ok(); }, { once: true });
    e.currentTime = t;
  });

  async function guard(fn: () => Promise<void>) {
    setErr(""); setBusy(true); stop.current = false; setHeat(null); setSel(undefined);
    try { await fn(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); setStatus(""); }
    setBusy(false);
  }

  const run = () => guard(async () => {
    setAnalysis(null); setLive(true); setProg(0);
    const e = v.current!;
    e.pause();
    if (!(e.duration > 0)) throw new Error("This video cannot be decoded by the browser. Try an MP4 (H.264) file.");
    await boot(); await ask0({ type: "reset" });
    const n = Math.max(1, Math.floor((e.duration - 0.05) / DT) + 1);
    for (let i = 0; i < n; i++) {
      await seek(Math.min(i * DT, e.duration - 0.05));
      const last = i === n - 1 || stop.current;
      const go = last || (i + 1) % 5 === 0;
      const p = go ? ask({ type: "frame", px: grab(), run: true, final: last, task, source: "browser" }, "analysis") : ask({ type: "frame", px: grab() }, "frame");
      const d = await p;
      setProg((i + 1) / n);
      setStatus(`Watched ${clock((i + 1) * DT)} of ${clock(e.duration)}${d.a?.msPerFrame ? `, ${Math.round(d.a.msPerFrame)} ms per frame` : ""}`);
      if (last) break;
    }
    setStatus(stop.current ? "Stopped. Results cover the part that was analyzed." : "Analysis complete.");
  });
  const ask0 = async (m: any) => worker.current!.postMessage(m);

  const webcam = () => guard(async () => {
    const s = await navigator.mediaDevices.getUserMedia({ video: true }).catch(() => { throw new Error("Camera access was not granted."); });
    cam.current = s; setVideo(null); setAnalysis(null); setLive(true);
    v.current!.srcObject = s; await v.current!.play();
    await boot(); await ask0({ type: "reset" });
    for (let i = 0; !stop.current; i++) {
      const t = performance.now();
      await ask({ type: "frame", px: grab(), run: true, task, source: "webcam" }, "analysis");
      setStatus(`Live from camera: ${clock((i + 1) * DT)}`);
      await new Promise((r) => setTimeout(r, Math.max(0, DT * 1000 - (performance.now() - t))));
    }
    s.getTracks().forEach((t) => t.stop()); v.current!.srcObject = null; cam.current = null; setStatus("Camera stopped.");
  });

  const pick = (f?: File) => {
    if (!f) return;
    const b = badFile(f); if (b) return setErr(b);
    setErr(""); setStatus(""); setAnalysis(null); setHeat(null); setLive(false); setVideo(URL.createObjectURL(f));
  };
  const example = async (s: Sample) => {
    setErr(""); setSel(undefined); setHeat(null); setLive(false); setTask(s.task); setVideo(s.url);
    const r: Analysis = await (await fetch(s.result)).json();
    setAnalysis(r); setStatus("This is a saved result for the example. Press Analyze to run the AI on it yourself.");
  };
  const choose = async (i: number) => {
    setSel(i); setHeat(null);
    const wide = matchMedia("(min-width: 1024px)").matches; // the reason sits beside the video on wide screens
    requestAnimationFrame(() => document.getElementById(wide ? "player" : "why")?.scrollIntoView({ block: "start" }));
    const s = a!.segments[i], f = Math.floor((s.start + s.end) / 2);
    if (v.current && !busy) {
      v.current.pause(); v.current.currentTime = f * DT;
      if (live && worker.current) { const d = await ask({ type: "evidence", frame: f, label: s.label, task: a!.task }, "evidence").catch(() => null); if (d) setHeat(d); }
    }
  };
  const seg = a && sel !== undefined ? a.segments[sel] : undefined;
  const cur = a && a.segments.find((s) => now >= s.start * DT && now < s.end * DT);
  const flagged = a ? a.segments.filter(isErr).length : 0;
  const lo = heat ? Math.min(...heat.map) : 0, hi = heat ? Math.max(...heat.map) : 1;

  const n = flagged + (a && !busy ? a.missing.length : 0);
  const none = !!a && !busy && !a.segments.length;
  const step = (k: number, t: string) => <h2 className="flex items-center gap-3 text-xl font-medium"><span className="grid size-8 place-items-center rounded-lg bg-navy font-display text-base text-white">{k}</span>{t}</h2>;

  const examples = samples.length > 0 && <Card title={a ? "Try another recording" : "Or try a real recording"} className={a ? "mt-6" : ""}>
            <ul className="divide-y divide-line">{samples.map((s) => <li key={s.id} className="flex items-center justify-between gap-4 py-3"><span className="min-w-0"><b className="font-medium">{s.task}</b><span className="block text-[15px] text-muted">{s.note}</span></span><button disabled={busy} className={`${Btn} shrink-0 border border-line bg-white hover:bg-violet/40`} onClick={() => example(s)}>Open</button></li>)}</ul>
            <p className="mt-2 text-sm text-muted">From CaptainCook4D test recordings, Apache License 2.0.</p></Card>;

  return (
    <Page title="Check a video" lead="Free, with no account. The AI runs on your own device, so your video is never uploaded.">
      {a && !busy && <ReportTabs />}
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-6">
          <Card>
            {step(1, "What is being cooked?")}
            <label className="mt-4 block"><span className="sr-only">Procedure</span>
              <select value={task} disabled={busy} onChange={(e) => setTask(e.target.value)} className="w-full rounded-lg border border-line bg-white px-4 py-3 text-lg">{tasks.map((t) => <option key={t}>{t}</option>)}</select>
            </label>
            <p className="mt-2 text-[15px] text-muted">The AI knows these five recipes. A video of anything else will give a meaningless answer.</p>
          </Card>
          <Card>
            {step(2, "Add the video")}
            {!video && !busy && <Drop onFile={pick} className="mt-4 min-h-56 p-6"><b className="block font-display text-xl font-medium">Drop a video here</b><span className="mt-1 block text-muted">or click to choose one, up to 300 MB</span></Drop>}
            <div id="player" className={`relative mt-4 scroll-mt-28 aspect-video overflow-hidden rounded-xl bg-navy ${video || busy ? "" : "hidden"}`}>
              <video ref={v} src={video ?? undefined} crossOrigin="anonymous" controls={!!video && !busy} playsInline muted preload="auto" className="h-full w-full object-contain" onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} onError={() => video && setErr("This video could not be loaded. Check the connection or try another file.")} />
              {heat && <div className="pointer-events-none absolute inset-0 grid" style={{ gridTemplateColumns: "repeat(16,1fr)", gridTemplateRows: "repeat(16,1fr)" }}>{heat.map.map((q, i) => <span key={i} style={{ background: `rgba(242,163,58,${Math.max(0, (q - lo) / (hi - lo) - 0.35) * 0.95})` }} />)}</div>}
            </div>
            {busy && <progress className="mt-4 h-2.5 w-full appearance-none overflow-hidden rounded-full bg-violet/40 [&::-moz-progress-bar]:bg-steel [&::-webkit-progress-bar]:bg-violet/40 [&::-webkit-progress-value]:bg-steel" value={prog} max={1} aria-label="Analysis progress" />}
            {heat && <p className="mt-2 text-[15px] text-muted">Amber regions look most like the learned normal execution of the selected step. This shows association, not cause.</p>}
            <p className="mt-2 min-h-6 text-[15px] text-muted" role="status">{status}</p>
            {err && <p role="alert" className="mt-2 rounded-lg border border-amber bg-amber/15 px-4 py-3">{err}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {busy ? <button className={`${Btn} bg-amber text-navy`} onClick={() => { stop.current = true; }}>Stop</button>
                : <button className={`${Btn} bg-steel px-8 py-3 text-lg text-white hover:bg-[#2A1CD0]`} disabled={!video} onClick={run}>Analyze</button>}
              {video && !busy && <Drop onFile={pick} className="rounded-lg! border! border-solid px-5 py-2.5 font-medium">Choose another video</Drop>}
              <button className={`${Btn} border border-line bg-white hover:bg-paper`} disabled={busy} onClick={webcam}>Use camera</button>
            </div>
          </Card>
          {!a && examples}
        </div>
        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <section aria-live="polite" className={`rounded-2xl p-6 ${a ? (n ? "bg-amber text-navy" : "bg-steel text-white") : "border border-line bg-white"}`}>
            {!a && step(3, "Get your report")}
            {a ? <><p>{busy ? "So far" : "Result"}</p><p className="font-display text-4xl font-medium leading-tight">{none ? "No steps recognized" : n ? `${n} thing${n > 1 ? "s" : ""} to check` : busy ? "Nothing flagged yet" : "No mistake found"}</p>
              {none ? <p className="mt-2">The AI could not match this video to the recipe. Check that the right recipe is chosen and that hands and food are clearly visible.</p> : <p className="mt-2">{flagged} step{flagged === 1 ? "" : "s"} flagged{busy ? "" : `, ${a.missing.length} possibly skipped`}. These are hints and often wrong, so look at the moment yourself.</p>}</>
              : <p className="mt-3 text-muted">You will see which steps the AI recognized, what looks wrong and why. A 7-minute video takes about 2 minutes on a laptop.</p>}
          </section>
          {a && <Card>
            <dl className="space-y-4">
              <div><dt className="text-[15px] text-muted">Looks like</dt><dd className="font-medium">{a.activity[0] && !none ? `${a.activity[0].task} (${Math.round(a.activity[0].p * 100)}%)` : "Not clear yet"}</dd></div>
              <div><dt className="text-[15px] text-muted">Happening at this moment of the video</dt><dd className="font-medium">{cur ? cur.name : "No step"}</dd></div>
              <div><dt className="text-[15px] text-muted">Expected next, after the watched part</dt><dd className="font-medium">{a.next[0] && !none ? `${a.next[0].name} (${Math.round(a.next[0].p * 100)}%)` : "Not clear yet"}</dd></div>
            </dl>
          </Card>}
          {a && <div id="why" className="scroll-mt-24"><Card title="Why?">
            {seg ? <div className="space-y-4">
              <p className="text-lg"><b className="font-semibold">{seg.category}.</b> {isErr(seg) ? seg.explanation : "This step looks like the correct videos the AI learned from."}</p>
              <details className="rounded-lg bg-paper px-4 py-3"><summary className="cursor-pointer font-medium">Technical details</summary>
                <dl className="my-4 grid grid-cols-[100px_1fr] gap-y-1.5 text-[15px]"><dt className="text-muted">Recognized</dt><dd>{seg.name}</dd><dt className="text-muted">Expected</dt><dd>{seg.expected}</dd><dt className="text-muted">Confidence</dt><dd>{Math.round(seg.confidence * 100)}%</dd><dt className="text-muted">Score</dt><dd>{seg.score.toFixed(2)} (limit {a.tau.toFixed(2)}). A broken order raises an alert on its own.</dd></dl>
                {!isErr(seg) && <p className="mb-4 text-[15px]">{seg.explanation}</p>}
                <Terms s={seg} lambda={lambda} />
                {!live && <p className="mt-3 text-sm text-muted">Visual evidence is available after pressing Analyze.</p>}
              </details>
            </div> : <p className="text-muted">Click a step in the timeline to jump to it and read the reason.</p>}
          </Card></div>}
        </div>
      </div>
      {a && <Card title="Procedure timeline" className="mt-6">
        <Timeline a={a} sel={sel} onSel={choose} now={now} />
        {none && <p className="text-muted">No step was recognized, so there is nothing to show here.</p>}
        {!busy && !none && a.missing.length > 0 && <div className="mt-5 border-t border-line pt-4"><h3 className="text-lg font-medium">Possibly skipped steps</h3><p className="text-[15px] text-muted">Not recognized anywhere in the video. Often they happened and the AI missed them.</p><ul className="mt-2 list-disc pl-5">{a.missing.map((m) => <li key={m}>{m}</li>)}</ul></div>}
      </Card>}
      {a?.truth && <Card title="What people marked in this recording" className="mt-6">
        <p className="mb-3 text-muted">The AI gave the right label to {Math.round((a.accuracy ?? 0) * 100)}% of the moments it looked at.{a.truthMissing?.length ? ` Truly skipped: ${a.truthMissing.join("; ")}.` : " No step was skipped."}</p>
        <Table head={["Step", "Mistakes marked by people", "Time"]} rows={a.truth.map((s) => [s.name, s.errors.join(", ") || "none", `${clock(s.start * DT)}–${clock(s.end * DT)}`])} />
      </Card>}
      {a && examples}
    </Page>
  );
}
