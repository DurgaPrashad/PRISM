import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ApproveDemo, PaceDemo } from "@/components/rsi-demo";
import { Cta, Tag } from "@/components/ui";
import { REPO } from "@/lib/site";
import results from "@/public/data/results.json";

export const metadata: Metadata = {
  title: "RSI: recursive self-improvement with people in control | PRISM",
  description: "How PRISM plans to let AI learn from AI. Security first, a person approves every update, and the AI advances only as fast as people can control it.",
};
const m = results.macros as Record<string, string | number>;
const H2 = ({ children }: { children: ReactNode }) => <h2 className="max-w-3xl text-4xl font-medium leading-tight md:text-5xl">{children}</h2>;
const A = ({ id, children }: { id: string; children: ReactNode }) => <a className="text-steel underline underline-offset-4" href={`https://arxiv.org/abs/${id}`}>{children}</a>;

const RING: [string, string, number, number][] = [["1. Try", "on new videos", 210, 52], ["2. Teach", "AI checks AI", 368, 210], ["3. Test", "on sealed videos", 210, 368], ["4. Update", "or go back", 52, 210]];
const Loop = () => (
  <svg viewBox="-34 -10 488 440" role="img" aria-label="The loop: the AI tries, AI teaches AI, the result is tested on sealed videos, and a person in the centre decides before any update" className="mx-auto w-full max-w-[470px] font-display">
    <circle cx="210" cy="210" r="158" fill="none" stroke="#C9C4FF" strokeOpacity=".55" strokeWidth="2" strokeDasharray="3 8" strokeLinecap="round" />
    {[45, 135, 225, 315].map((a) => <path key={a} d="M-6-7 5 0-6 7" transform={`rotate(${a} 210 210) translate(210 52)`} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />)}
    {RING.map(([t, d, x, y]) => <g key={t}><rect x={x - 76} y={y - 33} width="152" height="66" rx="14" fill="#0B0A1E" stroke="#fff" strokeOpacity=".3" /><text x={x} y={y - 3} textAnchor="middle" fill="#fff" fontSize="20">{t}</text><text x={x} y={y + 19} textAnchor="middle" fill="#C9C4FF" fontSize="15">{d}</text></g>)}
    <circle cx="210" cy="210" r="68" fill="#F2A33A" />
    <text x="210" y="206" textAnchor="middle" fill="#0B0A1E" fontSize="21" fontWeight="600">A person</text><text x="210" y="230" textAnchor="middle" fill="#0B0A1E" fontSize="21" fontWeight="600">decides</text>
  </svg>
);

const RULES: [string, string][] = [
  ["Locked away", "Every new version trains in an isolated machine without internet access. It cannot reach the live site or the version people use."],
  ["Cannot mark its own work", "The tests, the limits and the approval step are stored where the AI can neither read nor write. An attempt to change them stops the loop."],
  ["Checked lessons", "Each training video keeps a record of where it came from. Unknown sources are left out, so nobody can slip in bad lessons."],
  ["Always a way back", "Every version is signed and stored. Going back to the previous one is practised before a new one goes into use."],
  ["A stop button", "Any reviewer can stop the loop alone. Starting it again takes two people."],
  ["Private by default", "Your videos stay in your browser today. A video would become a lesson only if its owner agrees."],
];
const LEVELS: [string, string, string][] = [
  ["1", "AI suggests", "People label, train and approve everything."],
  ["2", "AI prepares", "AI labels and trains in isolation. People check samples and approve every update."],
  ["3", "AI researches", "AI also proposes what to try next. People choose the goals and approve every update."],
];
const LEARN: [string, string, string][] = [
  ["A large AI teaches a small one", "A large model has time to study a video again and again. The small one has to work live, in your browser. The large model explains each step and the small one learns to give the same answer from less.", "The large model watches the whole video and labels 1:38 as “stir the egg”. The small one learns to say so at 1:38, without seeing what comes later."],
  ["Two AIs check each other", "One AI looks at the picture. The other knows the order of the steps. When both agree, the moment can become a lesson. When they disagree, a person looks.", "The picture says “add salsa”. The order says the egg is not cooked yet. Did the person make a mistake, or did the AI misread the picture? That one goes to a human."],
  ["One AI sets traps for another", "The first builds mistakes on purpose by moving or removing steps in a correct video. The second has to find them. We know the right answer, because we made the mistake.", "Take a correct ramen video and cut out one step. If the second AI does not notice, the next round contains more examples like it."],
];
const IDEAS: { t: string; idea: string; test: string; wrong: string; near: ReactNode }[] = [
  { t: "Pace set by measured human control", idea: "Bad updates are planted among the real ones, and we count how many the reviewers catch. That number sets how many updates may go into use. If people catch less, the AI slows down by itself.",
    test: "Compare a fixed update speed with a speed tied to the catch rate, using the same reviewers and the same planted faults.", wrong: "The paced loop lets through as many bad updates as the fixed one.",
    near: <>Nearest work: <A id="2611.21832">auditors looking for planted sabotage</A>. It measures how well people catch faults. Its summary does not mention using the result to set the speed of a learning system.</> },
  { t: "A referee the AI cannot learn", idea: "The recipe’s step order, written by people, judges every label the AI makes for itself. It stays outside the loop and is never trained, so the AI cannot slowly bend it to its own errors.",
    test: "Train three rounds on self-made labels, with a fixed referee, with a referee that is updated too, and with none.", wrong: "After three rounds, the fixed referee is no better than keeping only confident labels.",
    near: <>Nearest work: <a className="text-steel underline underline-offset-4" href="https://proceedings.neurips.cc/paper_files/paper/2023/file/d62e65cfdba247e0cd7cac5964f9fbd9-Paper-Conference.pdf">video-mined task graphs</a>, which correct step labels with a graph learned from video. Ours is fixed and used over repeated rounds.</> },
  { t: "Ask people where two AIs disagree", idea: "Human time is scarce. People get only the moments where the picture and the step order contradict each other, because either the person made a mistake or the AI did.",
    test: "Give people the same number of minutes to label disagreements, uncertain moments or random moments. Then compare the trained models.", wrong: "Random moments teach the AI just as much.",
    near: <>Nearest work: active learning and co-training, both well known. We found no study that uses the clash between a video model and a task graph to choose the questions.</> },
  { t: "A mistake maker that gets harder", idea: "The mistake maker builds more of the faults the checker missed last time. People inspect a sample to keep the mistakes realistic.",
    test: "Train on built mistakes, then test only on real mistakes made by real people.", wrong: "The checker gets better at built mistakes but not at real ones.",
    near: <>Nearest work: <A id="2604.15134">PIE-V</A>, which adds human-like mistakes to correct videos for benchmarking. Its summary describes no loop in which the maker adapts to the checker.</> },
];
const WORLD: [string, string, string][] = [
  ["2505.22954", "Darwin Gödel Machine", "A coding AI rewrote its own code and kept what worked. Its score on real programming problems rose from 20% to 50%. It ran in a sandbox with human oversight."],
  ["2506.13131", "AlphaEvolve", "An AI that improves algorithms. One result sped up the training of the same language model it is built on."],
  ["2609.26457", "AIDE²", "A research AI improved itself seven times in an 8-day run, judged by tests it could not see."],
  ["2312.09390", "Weak-to-strong generalization", "A strong model trained by a weaker one did better than its teacher, though not as well as it could have."],
  ["2404.01413", "Model collapse", "Models trained only on AI output get worse each round. Keeping the original real data prevented that in the study. This is why our real videos always stay in the lessons."],
  ["2611.10787", "TRUST", "Simply keeping the higher score accepted worse updates 46% of the time. A statistical test cut that to 3%. We plan to use this kind of test."],
];
const PLAN: [string, string, string][] = [
  ["Build the control room", "Isolated training, sealed test videos labelled by people, signed versions, a stop button and a rehearsed way back.", "A planted bad update is blocked and undone."],
  ["One round by hand", "A large AI labels new correct videos, the referee filters them, people check samples, and the small model is trained once.", `Steps are recognized clearly better than today’s ${m.TASAccFin}% on the sealed videos, and false alarms stay within the limit.`],
  ["Three rounds in a row", "The same loop, with every update approved by a person. This tests whether gains add up or fade.", "Each round helps, and no recipe gets worse."],
  ["Traps and self-chosen lessons", "Add the mistake maker and let the AI suggest what to learn next.", "More real mistakes are found, not only built ones."],
  ["Publish everything", "Code, results and failed attempts, so others can repeat it.", "Someone outside the project can reproduce the result."],
];

export default function Rsi() {
  return (
    <main>
      <section className="glow relative -mt-[76px] overflow-hidden pt-[76px] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-14 lg:min-h-[680px] lg:grid-cols-[1.1fr_1fr]">
          <div>
            <Tag dark>In research, not running yet</Tag>
            <h1 className="mt-6 text-[2.6rem] font-medium leading-[1.05] md:text-6xl">AI that learns from AI, with people in control</h1>
            <p className="mt-6 max-w-xl text-lg text-white/85 md:text-xl">Recursive self-improvement (RSI) means an AI helps to build its next, better version, and that version helps to build the one after it. We are working on bringing this to PRISM.</p>
            <p className="mt-4 max-w-xl text-lg text-white/85 md:text-xl">A human stays in the loop. No update goes into use without a person’s approval.</p>
            <div className="mt-9 flex flex-wrap gap-3"><Cta href="#security">Security first</Cta><Cta href="#learn" tone="line">How AI learns from AI</Cta></div>
          </div>
          <Loop />
        </div>
      </section>

      <section id="security" className="mx-auto max-w-6xl px-5 pt-24">
        <H2>Security is our first priority</H2>
        <p className="mt-8 max-w-4xl border-l-4 border-amber pl-6 font-display text-2xl leading-snug md:text-4xl">AI should advance only as fast as people can control it.</p>
        <p className="mt-8 max-w-3xl text-lg text-muted">An AI that improves itself can also repeat its own errors, or learn to please the test instead of doing the job. So control is built before the learning starts. These are the rules the loop has to follow.</p>
        <dl className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">{RULES.map(([t, d]) => <div key={t} className="border-t-2 border-navy pt-4"><dt className="font-display text-xl font-medium">{t}</dt><dd className="mt-2 text-muted">{d}</dd></div>)}</dl>

        <h3 className="mt-20 text-3xl font-medium">How control sets the speed</h3>
        <p className="mt-3 max-w-3xl text-lg text-muted">An approval button alone is weak protection. In <A id="2611.21832">a 2026 study</A>, human auditors fully identified planted sabotage in only 17% of cases. So we want to measure human control, and let that number limit the AI. Move the sliders:</p>
        <div className="mt-7"><PaceDemo /></div>
        <p className="mt-3 text-[15px] text-muted">An example of the rule. The 80% limit is our starting proposal and still has to be tested.</p>

        <h3 className="mt-20 text-3xl font-medium">Freedom is earned one level at a time</h3>
        <ol className="mt-7 grid gap-5 md:grid-cols-3">{LEVELS.map(([n, t, d], i) => <li key={n} className={`rounded-3xl p-7 ${i ? "border border-line bg-white" : "bg-navy text-white"}`}><span className={i ? "text-muted" : "text-violet"}>Level {n}{i ? "" : ", where we start"}</span><h4 className="mt-1 font-display text-2xl font-medium">{t}</h4><p className={`mt-2 ${i ? "text-muted" : "text-white/80"}`}>{d}</p></li>)}</ol>
        <p className="mt-6 max-w-3xl text-lg">Moving up needs proof that people catch bad updates at the current level. One serious incident moves the AI down again. At every level, a person approves each update.</p>
      </section>

      <section className="mt-28 bg-navy py-24 text-white">
        <div className="mx-auto max-w-6xl px-5">
          <H2>Be the human in the loop</H2>
          <p className="mb-9 mt-4 max-w-2xl text-lg text-white/75">The AI proposes four updates to itself. Automatic checks can refuse them, but only you can let one through. The updates and numbers are made up for this example.</p>
          <ApproveDemo />
        </div>
      </section>

      <section id="learn" className="mx-auto max-w-6xl px-5 pt-28">
        <H2>How AI will learn from AI</H2>
        <p className="mt-5 max-w-3xl text-lg text-muted">PRISM learns from few videos, because people have to label every step by hand. Other AIs can do part of that teaching. We plan three ways.</p>
        <div className="mt-10 divide-y divide-line border-y border-line">{LEARN.map(([t, d, e]) => <article key={t} className="grid gap-5 py-9 lg:grid-cols-2 lg:gap-14"><div><h3 className="text-2xl font-medium">{t}</h3><p className="mt-2 text-muted">{d}</p></div><p className="self-start rounded-2xl bg-white p-5"><b className="block font-display font-medium text-steel">Example</b>{e}</p></article>)}</div>
        <p className="mt-6 max-w-3xl text-lg">Real videos labelled by people always stay in the lessons. An AI that learns only from AI forgets what the real world looks like.</p>
      </section>

      <section id="research" className="mx-auto max-w-6xl px-5 pt-28">
        <H2>New research we want to do</H2>
        <p className="mt-5 max-w-3xl text-lg text-muted">Four ideas, each with a test that could prove us wrong. In our search in December 2026 we found no paper that does exactly this. A search can miss work, so we name the nearest we know. None of these experiments has been run yet.</p>
        <div className="mt-10 grid gap-5 lg:grid-cols-2">{IDEAS.map((x) => <article key={x.t} className="rounded-3xl border border-line bg-white p-7">
          <h3 className="text-2xl font-medium">{x.t}</h3><p className="mt-3">{x.idea}</p>
          <dl className="mt-5 space-y-3"><div><dt className="font-medium">How we test it</dt><dd className="text-muted">{x.test}</dd></div><div><dt className="font-medium">We are wrong if</dt><dd className="text-muted">{x.wrong}</dd></div></dl>
          <p className="mt-5 border-t border-line pt-4 text-[15px] text-muted">{x.near}</p></article>)}</div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-28">
        <H2>What others have already shown</H2>
        <ul className="mt-10 grid gap-x-10 gap-y-9 md:grid-cols-2 lg:grid-cols-3">{WORLD.map(([id, t, d]) => <li key={id} className="border-t-2 border-navy pt-4"><h3 className="text-xl font-medium"><A id={id}>{t}</A></h3><p className="mt-2 text-muted">{d}</p></li>)}</ul>
      </section>

      <section id="plan" className="mx-auto max-w-6xl px-5 pt-28">
        <H2>How we plan to build it</H2>
        <p className="mt-5 max-w-3xl text-lg text-muted">The next stage starts only when the one before it has passed. There are no dates, because the proof decides.</p>
        <ol className="mt-10 divide-y divide-line border-y border-line">{PLAN.map(([t, d, p], i) => <li key={t} className="grid gap-3 py-7 md:grid-cols-[56px_1.3fr_1fr] md:gap-8"><span className="grid size-10 place-items-center rounded-lg bg-navy font-display text-white">{i + 1}</span><div><h3 className="text-xl font-medium">{t}</h3><p className="mt-1 text-muted">{d}</p></div><p><b className="block font-medium">Passed when</b><span className="text-muted">{p}</span></p></li>)}</ol>
        <div className="mt-12 grid gap-8 md:grid-cols-2">
          <div><h3 className="text-2xl font-medium">What we have today</h3><p className="mt-2 text-muted">A small model that runs in the browser, step orders for 24 recipes that can act as the referee, and an adjustable false-alarm limit.</p></div>
          <div><h3 className="text-2xl font-medium">What is still missing</h3><p className="mt-2 text-muted">The loop itself, new videos, and a larger sealed test. PRISM does not improve itself today. It recognizes the right step in {m.TASAccFin}% of video moments, and that is the first thing we want to improve.</p></div>
        </div>
      </section>

      <section className="dusk mt-24 px-5 pb-28 pt-40 text-center">
        <h2 className="mx-auto max-w-3xl text-4xl font-medium leading-tight text-white md:text-6xl">Better AI, at a speed people can control</h2>
        <p className="mx-auto mt-5 max-w-xl text-lg text-white/90">See what PRISM can do now, or read the code and tell us what we missed.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3"><Cta href="/analyze">Check a video free</Cta><Cta href={REPO} tone="line">Open GitHub</Cta></div>
      </section>
    </main>
  );
}
