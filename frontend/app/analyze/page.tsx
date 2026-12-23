"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { clock, useStore } from "@/components/store";
import { isErr, Terms, Timeline } from "@/components/timeline";
import { Card, Page, Table } from "@/components/ui";
import { Btn } from "@/lib/site";
import type { Analysis } from "@/lib/types";

const MAXMB = 300, DT = 2;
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
    fetch("/data/samples.json").then((r) => r.json()).then(setSamples).catch(() => {});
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
      if (d.type === "progress") { setStatus(`Downloading the vision transformer (24 MB, first time only): ${Math.round(d.p * 100)}%`); return; }
      if (d.type === "analysis") setAnalysis(d.a);
      if (d.type === "error") { waiters.current.splice(0).forEach((w) => w.no(new Error(d.message))); return; }
      const i = waiters.current.findIndex((w) => w.type === d.type);
      if (i >= 0) waiters.current.splice(i, 1)[0].ok(d);
    };
    worker.current.onerror = (e) => waiters.current.splice(0).forEach((w) => w.no(new Error(e.message || "The inference worker stopped")));
    if (!(worker.current as any).ready) { setStatus("Loading the model"); await ask({ type: "init", origin: location.origin }, "ready"); (worker.current as any).ready = true; }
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
      setStatus(`Analyzed ${clock((i + 1) * DT)} of ${clock(e.duration)}${d.a?.msPerFrame ? `, ${Math.round(d.a.msPerFrame)} ms per frame` : ""}`);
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
    if (!/^video\//.test(f.type)) return setErr("Please choose a video file (MP4, WebM or MOV).");
    if (f.size > MAXMB * 1e6) return setErr(`This file is ${Math.round(f.size / 1e6)} MB. The limit is ${MAXMB} MB.`);
    setErr(""); setStatus(""); setAnalysis(null); setHeat(null); setLive(false); setVideo(URL.createObjectURL(f));
  };
  const example = async (s: Sample) => {
    setErr(""); setSel(undefined); setHeat(null); setLive(false); setTask(s.task); setVideo(s.url);
    const r: Analysis = await (await fetch(s.result)).json();
    setAnalysis(r); setStatus("Showing the stored output of the same model for this recording. Press Analyze to recompute it here.");
  };
  const choose = async (i: number) => {
    setSel(i); setHeat(null);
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

  return (
    <Page title="Analyze a procedure" lead="Choose the recipe, then a video. The Vision Transformer runs in your browser, so your video never leaves this device.">
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm font-medium">Procedure
              <select value={task} disabled={busy} onChange={(e) => setTask(e.target.value)} className="mt-1 block rounded-md border border-line bg-white px-3 py-2.5 text-base">{tasks.map((t) => <option key={t}>{t}</option>)}</select>
            </label>
            <label className={`${Btn} cursor-pointer border border-navy bg-white hover:bg-slate-100 ${busy ? "pointer-events-none opacity-50" : ""}`}>Choose video
              <input data-testid="file" type="file" accept="video/*" className="sr-only" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} />
            </label>
            <button className={`${Btn} border border-navy bg-white hover:bg-slate-100`} disabled={busy} onClick={webcam}>Use camera</button>
            {busy ? <button className={`${Btn} bg-amber text-navy`} onClick={() => { stop.current = true; }}>Stop</button>
              : <button className={`${Btn} bg-navy text-white hover:bg-steel`} disabled={!video} onClick={run}>Analyze</button>}
          </div>
          <div className="relative mt-4 aspect-video overflow-hidden rounded-lg bg-navy">
            <video ref={v} src={video ?? undefined} crossOrigin="anonymous" controls={!!video && !busy} playsInline muted preload="auto" className="h-full w-full object-contain" onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} onError={() => video && setErr("This video could not be loaded. Check the connection or try another file.")} />
            {!video && !busy && <p className="absolute inset-0 grid place-items-center px-6 text-center text-slate-300">Choose a video, or open one of the example recordings.</p>}
            {heat && <div className="pointer-events-none absolute inset-0 grid grid-cols-16 grid-rows-16" style={{ gridTemplateColumns: "repeat(16,1fr)", gridTemplateRows: "repeat(16,1fr)" }}>{heat.map.map((q, i) => <span key={i} style={{ background: `rgba(232,163,61,${Math.max(0, (q - lo) / (hi - lo) - 0.35) * 0.95})` }} />)}</div>}
          </div>
          {busy && <progress className="mt-3 h-2 w-full appearance-none overflow-hidden rounded bg-slate-200 [&::-moz-progress-bar]:bg-steel [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-value]:bg-steel" value={prog} max={1} aria-label="Analysis progress" />}
          <p className="mt-2 min-h-6 text-sm text-muted" role="status">{status}</p>
          {err && <p role="alert" className="mt-2 rounded-md border border-amber bg-amber/10 px-4 py-3">{err}</p>}
          {heat && <p className="mt-1 text-sm text-muted">Amber regions look most like the learned normal execution of the selected step. This shows association, not cause.</p>}
          {samples.length > 0 && <div className="mt-5"><h2 className="font-semibold">Example recordings</h2>
            <ul className="mt-2 divide-y divide-line border-y border-line">{samples.map((s) => <li key={s.id} className="flex items-center justify-between gap-4 py-3"><span className="min-w-0"><b className="font-medium">{s.task}</b><span className="block text-sm text-muted">{s.note}</span></span><button disabled={busy} className={`${Btn} shrink-0 border border-line bg-white hover:bg-slate-100`} onClick={() => example(s)}>Open</button></li>)}</ul>
            <p className="mt-2 text-sm text-muted">From CaptainCook4D test recordings, Apache License 2.0.</p></div>}
        </div>
        <div className="space-y-5">
          <Card>
            <dl className="grid grid-cols-2 gap-x-5 gap-y-4">
              <div className="col-span-2"><dt className="text-sm text-muted">Recognized activity</dt><dd className="font-medium">{a?.activity[0] ? `${a.activity[0].task} (${Math.round(a.activity[0].p * 100)}%)` : "Not analyzed"}</dd></div>
              <div className="col-span-2"><dt className="text-sm text-muted">Step at the current video time</dt><dd className="font-medium">{cur ? cur.name : a ? "No step (background)" : "Not analyzed"}</dd></div>
              <div className="col-span-2"><dt className="text-sm text-muted">Expected next, at the end of the analyzed part</dt><dd className="font-medium">{a?.next[0] ? `${a.next[0].name} (${Math.round(a.next[0].p * 100)}%)` : "Not analyzed"}</dd></div>
              <div><dt className="text-sm text-muted">Error status</dt><dd className="font-medium">{a ? (flagged ? `${flagged} issue${flagged > 1 ? "s" : ""} flagged` : "No issue flagged") : "Not analyzed"}</dd></div>
              <div><dt className="text-sm text-muted">Highest anomaly score</dt><dd className="font-medium tabular-nums">{a?.segments.length ? `${Math.max(...a.segments.map((s) => s.score)).toFixed(2)} (limit ${a.tau.toFixed(2)})` : "Not analyzed"}</dd></div>
            </dl>
          </Card>
          <Card title="Explanation">
            {seg ? <div className="space-y-4">
              <p><b className="font-semibold">{seg.category}.</b> {seg.explanation}</p>
              <dl className="grid grid-cols-[110px_1fr] gap-y-1.5 text-[15px]"><dt className="text-muted">Actual</dt><dd>{seg.name}</dd><dt className="text-muted">Expected</dt><dd>{seg.expected}</dd><dt className="text-muted">Confidence</dt><dd>{Math.round(seg.confidence * 100)}% in the recognized step</dd><dt className="text-muted">Score</dt><dd>{seg.score.toFixed(2)} (limit {a!.tau.toFixed(2)})</dd></dl>
              <Terms s={seg} lambda={lambda} />
              {!live && <p className="text-sm text-muted">Visual evidence is available after pressing Analyze.</p>}
            </div> : <p className="text-muted">{a ? "Select a step in the timeline to see why it was accepted or flagged." : "Explanations appear after an analysis."}</p>}
          </Card>
        </div>
      </div>
      {a && <Card title="Procedure timeline" className="mt-6">
        <Timeline a={a} sel={sel} onSel={choose} now={now} />
        {!busy && a.missing.length > 0 && <div className="mt-5 border-t border-line pt-4"><h3 className="font-semibold">Possibly omitted steps</h3><p className="text-sm text-muted">Not recognized anywhere in the video. Often the model missed them.</p><ul className="mt-1 list-disc pl-5">{a.missing.map((m) => <li key={m}>{m}</li>)}</ul></div>}
      </Card>}
      {a?.truth && <Card title="Human annotation of this recording" className="mt-6">
        <p className="mb-3 text-muted">{Math.round((a.accuracy ?? 0) * 100)}% of the sampled frames carry the same label as the annotation.{a.truthMissing?.length ? ` Truly omitted: ${a.truthMissing.join("; ")}.` : " No step was omitted."}</p>
        <Table head={["Step", "Errors marked by annotators", "Time"]} rows={a.truth.map((s) => [s.name, s.errors.join(", ") || "none", `${clock(s.start * DT)}–${clock(s.end * DT)}`])} />
      </Card>}
    </Page>
  );
}
