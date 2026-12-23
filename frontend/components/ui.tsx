"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="25" y="8" width="14" height="10" rx="2" fill="currentColor" />
      <rect x="18" y="22" width="28" height="10" rx="2" fill="currentColor" />
      <rect x="21" y="36" width="42" height="10" rx="2" fill="#E8A33D" />
      <rect x="4" y="50" width="56" height="10" rx="2" fill="currentColor" />
    </svg>
  );
}

const NAV = [["/analyze", "Analyze"], ["/activity", "Activity"], ["/errors", "Errors"], ["/research", "Research"], ["/about", "About"]];
export const REPO = "https://github.com/DurgaPrashad/PRISM";

export function Header() {
  const p = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="bg-navy text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-semibold tracking-wide"><Mark />PRISM</Link>
        <button className="rounded border border-white/30 px-3 py-1.5 text-sm md:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>Menu</button>
        <nav className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-16 z-20 flex-col gap-1 bg-navy px-5 pb-4 md:static md:flex md:flex-row md:items-center md:gap-6 md:p-0`}>
          {NAV.map(([h, t]) => (
            <Link key={h} href={h} onClick={() => setOpen(false)} aria-current={p === h ? "page" : undefined}
              className={`py-2 text-[15px] ${p === h ? "text-white underline decoration-amber decoration-2 underline-offset-8" : "text-slate-300 hover:text-white"}`}>{t}</Link>
          ))}
          <a href={REPO} className="py-2 text-[15px] text-slate-300 hover:text-white">GitHub</a>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-muted md:flex-row md:justify-between">
        <p>PRISM. A research prototype, not a safety device.</p>
        <p><a className="underline" href="/PRISM_Research_Paper.pdf">Paper</a> &nbsp; <a className="underline" href="/PRISM_Presentation.pdf">Slides</a> &nbsp; <a className="underline" href={REPO}>Source code</a></p>
      </div>
    </footer>
  );
}

export const Page = ({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) => (
  <main className="mx-auto max-w-6xl px-5 pt-12">
    <h1 className="max-w-3xl text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1>
    {lead && <p className="mt-3 max-w-2xl text-lg text-muted">{lead}</p>}
    {children}
  </main>
);
export const Card = ({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) => (
  <section className={`rounded-lg border border-line bg-white p-5 ${className}`}>{title && <h2 className="mb-3 font-semibold">{title}</h2>}{children}</section>
);
export function Table({ head, rows, bold }: { head: string[]; rows: (string | number)[][]; bold?: number }) {
  return (
    <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-[15px]">
      <thead><tr className="border-b-2 border-navy text-left">{head.map((h, i) => <th key={i} className={`py-2 pr-4 font-semibold ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} className={`border-b border-line ${i === bold ? "font-semibold" : ""}`}>{r.map((c, j) => <td key={j} className={`py-2 pr-4 ${j ? "text-right tabular-nums" : ""}`}>{c}</td>)}</tr>)}</tbody>
    </table></div>
  );
}
export const Btn = "inline-flex items-center justify-center rounded-md px-5 py-2.5 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";
