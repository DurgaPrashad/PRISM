"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { badFile, Drop } from "./drop";
import { useStore } from "./store";

export function FreeCheck() {
  const { setVideo, setAnalysis, setLive } = useStore();
  const [err, setErr] = useState("");
  const go = useRouter();
  const pick = (f: File) => { const b = badFile(f); if (b) return setErr(b); setAnalysis(null); setLive(false); setVideo(URL.createObjectURL(f)); go.push("/analyze"); };
  return (
    <section aria-labelledby="free" className="relative z-10 mx-auto -mt-16 max-w-6xl px-5">
      <div className="grid gap-7 rounded-3xl border border-line bg-white p-6 shadow-[0_30px_80px_-30px_rgb(20_10_120/.45)] md:p-9 lg:grid-cols-[1fr_1.15fr] lg:items-center">
        <div>
          <h2 id="free" className="text-3xl font-medium md:text-4xl">Check your own video, free</h2>
          <p className="mt-3 text-muted">Film yourself cooking and let the AI look for skipped, swapped or repeated steps. No account and no payment. Your video stays on your device.</p>
          <p className="mt-3 text-[15px] text-muted">It knows five recipes today: microwave egg sandwich, breakfast burritos, cucumber raita, ramen and spiced hot chocolate.</p>
        </div>
        <div>
          <Drop onFile={pick} className="min-h-48 p-6"><b className="block font-display text-xl font-medium">Drop a video here</b><span className="mt-1 block text-muted">or click to choose one (MP4, WebM or MOV)</span></Drop>
          {err && <p role="alert" className="mt-3 rounded-lg bg-amber/20 px-4 py-2.5">{err}</p>}
          <p className="mt-4">No video ready? <Link href="/analyze?example=1_30" className="font-medium text-steel underline underline-offset-4">Try a real cooking recording</Link></p>
        </div>
      </div>
    </section>
  );
}
