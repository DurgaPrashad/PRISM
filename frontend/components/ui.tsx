"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { PHOTOS, REPO, TOPIC } from "@/lib/site";

export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="25" y="8" width="14" height="10" rx="2" fill="currentColor" />
      <rect x="18" y="22" width="28" height="10" rx="2" fill="currentColor" />
      <rect x="21" y="36" width="42" height="10" rx="2" fill="#F2A33A" />
      <rect x="4" y="50" width="56" height="10" rx="2" fill="currentColor" />
    </svg>
  );
}
const Chevrons = () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 2.5 6.5 7 2 11.5M7 2.5 11.5 7 7 11.5" /></svg>;

/** Main call to action: label plus a square arrow tile. */
export function Cta({ href, children, tone = "light", small }: { href: string; children: ReactNode; tone?: "light" | "solid" | "line"; small?: boolean }) {
  const T = { light: ["bg-white text-navy hover:bg-violet", "bg-steel text-white"], solid: ["bg-steel text-white hover:bg-[#2A1CD0]", "bg-white text-steel"], line: ["border border-white/40 text-white hover:bg-white/10", "bg-white/15 text-white"] }[tone];
  return (
    <Link href={href} className={`group inline-flex items-center gap-4 rounded-lg p-1.5 pl-5 font-display font-medium transition-colors ${small ? "text-[15px]" : "text-[17px]"} ${T[0]}`}>
      {children}<span className={`grid place-items-center rounded-md transition-transform group-hover:translate-x-0.5 ${small ? "size-8" : "size-10"} ${T[1]}`}><Chevrons /></span>
    </Link>
  );
}
export const Tag = ({ children, dark }: { children: ReactNode; dark?: boolean }) => (
  <p className={`inline-block rounded-md border px-3 py-1 font-display text-sm ${dark ? "border-white/30 text-violet" : "border-steel/35 text-steel"}`}>{children}</p>
);
export function Photo({ name, alt, className = "", sizes = "100vw", eager }: { name: keyof typeof PHOTOS; alt: string; className?: string; sizes?: string; eager?: boolean }) {
  const u = (w: number) => `https://images.unsplash.com/${PHOTOS[name].id}?auto=format&q=75&w=${w}&${name === "glasses" ? "fit=crop&crop=right&ar=0.74" : "fit=max"}`;
  return <img src={u(1200)} srcSet={[480, 800, 1200, 1800].map((w) => `${u(w)} ${w}w`).join(", ")} sizes={sizes} alt={alt} crossOrigin="anonymous" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} className={`object-cover ${className}`} />;
}

const NAV = [["/analyze", "Check a video"], ["/#how", "How it works"], ["/#future", "Future"], ["/research", "Research"], ["/rsi", "RSI"], ["/about", "About"]];
export function Header() {
  const p = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 md:px-5">
      <div className="mx-auto max-w-6xl rounded-xl border border-white/15 bg-navy/85 text-white backdrop-blur-md">
        <div className="flex h-15 items-center justify-between gap-4 py-2 pl-4 pr-2">
          <Link href="/" className="flex items-center gap-2.5 font-display text-xl font-semibold"><Mark />PRISM</Link>
          <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
            {NAV.map(([h, t]) => <Link key={h} href={h} aria-current={p === h ? "page" : undefined} className={`text-[15px] ${p === h ? "font-medium text-white underline decoration-amber decoration-2 underline-offset-8" : "text-white/75 hover:text-white"}`}>{t}</Link>)}
            <a href={REPO} className="text-[15px] text-white/75 hover:text-white">GitHub</a>
          </nav>
          <div className="hidden lg:block"><Cta href="/analyze" small>Free check</Cta></div>
          <button className="rounded-lg border border-white/30 px-4 py-2 text-[15px] lg:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
        </div>
        {open && <nav aria-label="Main" className="flex flex-col border-t border-white/15 px-4 py-2 lg:hidden">
          {NAV.map(([h, t]) => <Link key={h} href={h} onClick={() => setOpen(false)} className="py-3 text-lg">{t}</Link>)}
          <a href={REPO} className="py-3 text-lg">GitHub</a>
        </nav>}
      </div>
    </header>
  );
}

export function Footer() {
  const home = ["/", "/rsi"].includes(usePathname());
  const col = (t: string, L: [string, string][]) => <div><h2 className="font-semibold text-white">{t}</h2><ul className="mt-3 space-y-2">{L.map(([h, x]) => <li key={h}><Link href={h} className="text-white/75 hover:text-white">{x}</Link></li>)}</ul></div>;
  return (
    <footer className={`text-[15px] text-white/75 ${home ? "bg-[#0B0838]" : "mt-24 bg-navy"}`}>
      <div className="mx-auto max-w-6xl px-5 pb-10 pt-14">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr]">
          <div><p className="flex items-center gap-2.5 font-display text-2xl font-semibold text-white"><Mark />PRISM</p><p className="mt-4 max-w-sm">{TOPIC}.</p><p className="mt-3 max-w-sm">A research prototype, not a safety device.</p></div>
          {col("Use it", [["/analyze", "Check a video"], ["/activity", "Steps report"], ["/errors", "Mistakes report"]])}
          {col("Understand it", [["/#how", "How it works"], ["/research", "Research"], ["/rsi", "Self-improving AI (RSI)"], ["/about", "About and limits"], [REPO, "Source code"]])}
        </div>
        <p className="mt-12 border-t border-white/15 pt-5 text-sm">Photos from Unsplash: {Object.values(PHOTOS).map((f, i) => <span key={f.id}>{i ? ", " : ""}<a className="underline decoration-white/30 hover:text-white" href={`https://unsplash.com/photos/${f.page}`}>{f.by}</a></span>)}.</p>
      </div>
    </footer>
  );
}

export const Page = ({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) => (
  <main className="mx-auto max-w-6xl px-5 pt-14">
    <h1 className="max-w-3xl text-4xl font-medium leading-tight md:text-5xl">{title}</h1>
    {lead && <p className="mt-4 max-w-2xl text-lg text-muted">{lead}</p>}
    {children}
  </main>
);
export function ReportTabs() {
  const p = usePathname();
  return <nav aria-label="Report" className="mt-8 flex w-fit gap-1 rounded-xl border border-line bg-white p-1">{[["/analyze", "Check"], ["/activity", "Steps"], ["/errors", "Mistakes"]].map(([h, t]) => <Link key={h} href={h} aria-current={p === h ? "page" : undefined} className={`rounded-lg px-4 py-2 text-[15px] font-medium ${p === h ? "bg-navy text-white" : "text-muted hover:bg-paper"}`}>{t}</Link>)}</nav>;
}
export const Card = ({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) => (
  <section className={`rounded-2xl border border-line bg-white p-5 md:p-6 ${className}`}>{title && <h2 className="mb-3 text-xl font-medium">{title}</h2>}{children}</section>
);
export function Table({ head, rows, bold }: { head: string[]; rows: (string | number)[][]; bold?: number }) {
  return (
    <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-[15px]">
      <thead><tr className="border-b-2 border-navy text-left">{head.map((h, i) => <th key={i} className={`py-2.5 pr-4 font-semibold ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} className={`border-b border-line ${i === bold ? "font-semibold" : ""}`}>{r.map((c, j) => <td key={j} className={`py-2.5 pr-4 ${j ? "text-right tabular-nums" : ""}`}>{c}</td>)}</tr>)}</tbody>
    </table></div>
  );
}
