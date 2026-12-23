import Link from "next/link";
import { Btn, REPO } from "@/lib/site";
import results from "@/public/data/results.json";

const CAP = [
  ["Recognizes the activity and each step", "A DINOv2 vision transformer reads one frame every two seconds. A causal temporal transformer turns those frames into steps, using only the past."],
  ["Knows what should come next", "The recipe's task graph and a next-step predictor give the expected action at every moment."],
  ["Finds four kinds of mistake", "Steps that are missing, repeated, out of order, or done differently from normal executions."],
  ["Says why", "Every flag names the expected step, the broken prerequisite, the three score terms and the image regions involved."],
];
export default function Home() {
  return (
    <main>
      <section className="bg-navy text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-14 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight md:text-5xl">See the procedure. Catch the mistake. Know why.</h1>
            <p className="mt-5 max-w-xl text-lg text-slate-300">PRISM watches a person carry out a procedure, recognizes each step with a vision transformer, and points out what went wrong. It learns from correct executions only.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/analyze" className={`${Btn} bg-amber text-navy hover:bg-white`}>Start analyzing</Link>
              <a href="/PRISM_Research_Paper.pdf" className={`${Btn} border border-white/40 hover:bg-white/10`}>Read the paper</a>
              <a href={REPO} className={`${Btn} border border-white/40 hover:bg-white/10`}>View source</a>
            </div>
          </div>
          <ExampleStrip />
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 pt-16">
        <p className="max-w-3xl text-lg">Intelligent human activity understanding and procedural error detection using vision transformers. <b>PRISM</b> stands for Procedural Recognition and Intelligent Step Monitoring.</p>
        <dl className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">{CAP.map(([t, d]) => <div key={t} className="border-t-2 border-navy pt-4"><dt className="text-xl font-semibold">{t}</dt><dd className="mt-2 text-muted">{d}</dd></div>)}</dl>
      </section>
      <section className="mx-auto max-w-6xl px-5 pt-16">
        <h2 className="text-2xl font-semibold">How it works</h2>
        <img src="/figures/architecture.svg" alt="PRISM architecture: video frames, vision transformer, causal temporal transformer, graph-constrained decoding, calibrated error scoring, explanation" className="mt-5 w-full rounded-lg border border-line bg-white p-4" />
      </section>
      <section className="mx-auto grid max-w-6xl gap-10 px-5 pt-16 md:grid-cols-2">
        <div><h2 className="text-2xl font-semibold">Measured on real mistakes</h2>
          <p className="mt-3 text-muted">{results.headline}</p>
          <Link href="/research" className="mt-4 inline-block font-medium text-steel underline">All results and limits</Link></div>
        <div><h2 className="text-2xl font-semibold">Where it can go</h2>
          <p className="mt-3 text-muted">Assembly lines, laboratory protocols, clinical checklists, equipment maintenance and training. These are intended uses. So far PRISM has been tested on cooking procedures only.</p></div>
      </section>
    </main>
  );
}

function ExampleStrip() {
  const S: [string, number, number, string?][] = [["Coat ramekin", 0, 14], ["Pour egg", 16, 12], ["Add salsa", 30, 15, "Before the egg was cooked"], ["Microwave 30 s", 47, 20], ["Cut muffin", 69, 14], ["Place egg", 85, 13]];
  return (
    <figure className="min-w-0 rounded-lg bg-white p-5 text-[#14213A]">
      <ol className="space-y-2.5">{S.map(([n, a, w, e]) => (
        <li key={n} className="grid grid-cols-[118px_1fr] items-center gap-3 text-[15px]"><span>{n}</span>
          <span className="relative h-5 rounded-sm bg-slate-100"><span className={`absolute inset-y-0 rounded-sm ${e ? "bg-amber" : "bg-steel"}`} style={{ left: `${a}%`, width: `${w}%` }} />
            {e && <span className="absolute left-[46%] hidden whitespace-nowrap pl-1 text-sm leading-5 sm:inline">{e}</span>}</span></li>))}</ol>
      <figcaption className="mt-4 text-sm text-muted">Illustration of the output format.</figcaption>
    </figure>
  );
}
