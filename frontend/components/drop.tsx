"use client";
import { useState, type ReactNode } from "react";

export const MAXMB = 300;
export const badFile = (f: File) => (!/^video\//.test(f.type) ? "Please choose a video file (MP4, WebM or MOV)." : f.size > MAXMB * 1e6 ? `This file is ${Math.round(f.size / 1e6)} MB. The limit is ${MAXMB} MB.` : "");

/** Click or drop area for one video. The file stays in the browser. */
export function Drop({ onFile, disabled, children, className = "" }: { onFile: (f: File) => void; disabled?: boolean; children: ReactNode; className?: string }) {
  const [over, setOver] = useState(false);
  return (
    <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f && !disabled) onFile(f); }}
      className={`grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed text-center transition-colors focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-amber ${over ? "border-steel bg-violet/50" : "border-steel/40 bg-violet/15 hover:bg-violet/35"} ${disabled ? "pointer-events-none opacity-50" : ""} ${className}`}>
      <span>{children}</span>
      <input data-testid="file" type="file" accept="video/*" className="sr-only" disabled={disabled} onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
    </label>
  );
}
