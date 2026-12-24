import Link from "next/link";
import { Demo } from "@/components/demo";
import { FreeCheck } from "@/components/free-check";
import { Cta, Photo, Tag } from "@/components/ui";
import { TOPIC } from "@/lib/site";
import results from "@/public/data/results.json";

const m = results.macros as Record<string, string | number>;
const Num = ({ children }: { children: string }) => <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-navy font-display text-white">{children}</span>;

export default function Home() {
  return (
    <main>
      <section className="glow relative -mt-[76px] overflow-hidden pt-[76px] text-white">
        <div className="relative mx-auto grid max-w-6xl px-5 lg:min-h-[760px] lg:grid-cols-[1.05fr_1fr]">
          <div className="relative z-10 self-center pb-4 pt-14 lg:pb-32 lg:pt-10">
            <h1 className="text-[2.7rem] font-medium leading-[1.04] md:text-6xl xl:text-[4.4rem]">Humans show how. AI learns the steps.</h1>
            <p className="mt-6 max-w-lg text-lg text-white/85 md:text-xl">PRISM learns a task from videos of people doing it right. Then it watches a new video and says what was skipped, swapped or repeated.</p>
            <div className="mt-9 flex flex-wrap gap-3"><Cta href="/analyze">Check a video free</Cta><Cta href="/#how" tone="line">See how it works</Cta></div>
            <p className="mt-9 max-w-md text-[15px] text-violet">{TOPIC}</p>
          </div>
          <div className="relative -mx-5 h-[430px] lg:mx-0 lg:h-auto">
            <div className="absolute inset-0 overflow-hidden lg:-left-24 lg:-right-32">
              <Photo name="robot" eager alt="Side view of a white humanoid robot" sizes="(min-width:1024px) 60vw, 100vw" className="h-full w-full -scale-x-100 object-[55%_30%] mix-blend-screen [mask-image:linear-gradient(90deg,transparent,#000_22%,#000_86%,transparent),linear-gradient(#000_78%,transparent)] [mask-composite:intersect]" />
              <span className="scan [mask-image:radial-gradient(closest-side,#000,transparent)]" />
            </div>
            <ul className="absolute inset-0 hidden font-display text-[15px] lg:block">
              {([["1", "Sees each step", "left-0 top-[24%]"], ["2", "Knows what comes next", "right-0 top-[52%]"], ["3", "Explains the mistake", "left-6 top-[74%]"]] as const).map(([n, t, c]) => <li key={n} className={`absolute flex items-center gap-2 rounded-lg bg-night/70 p-1.5 pr-3 backdrop-blur ${c}`}><span className="grid size-7 place-items-center rounded-md bg-white text-navy">{n}</span>{t}</li>)}
            </ul>
          </div>
        </div>
        <div className="h-24" />
      </section>
      <FreeCheck />

      <section className="mx-auto grid max-w-6xl gap-10 px-5 pt-28 lg:grid-cols-2 lg:items-center lg:gap-16">
        <Photo name="hands" alt="A person's finger touches the open palm of a white robot hand" sizes="(min-width:1024px) 560px, 100vw" className="rise aspect-[4/3.6] w-full rounded-3xl object-[62%_50%]" />
        <div>
          <h2 className="text-4xl font-medium leading-tight md:text-5xl">You learned by watching someone. So can a machine.</h2>
          <p className="mt-5 text-lg text-muted">Nobody writes down every mistake a cook could make. A teacher shows the right way, and you notice when something is off. PRISM works the same way.</p>
          <ol className="mt-8 space-y-6">
            {[["People show the task", "Videos of the task done correctly are the only lessons it needs."], ["AI learns what normal looks like", "Which step is which, and which step has to come before another."], ["Now it can check anyone", "A new video is compared with what it learned, step by step."]].map(([t, d], i) => <li key={t} className="flex gap-4"><Num>{String(i + 1)}</Num><span><b className="font-display text-xl font-medium">{t}</b><span className="block text-muted">{d}</span></span></li>)}
          </ol>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 pt-32">
        <h2 className="max-w-2xl text-4xl font-medium leading-tight md:text-5xl">From a cooking video to a clear answer</h2>
        <div className="mt-10 grid gap-5 lg:grid-cols-6">
          <article className="rise relative min-h-[380px] overflow-hidden rounded-3xl text-white lg:col-span-3">
            <Photo name="lesson" alt="A cook cracks an egg over a steel bowl while another person works beside them" sizes="(min-width:1024px) 560px, 100vw" className="absolute inset-0 h-full w-full object-[60%_50%]" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night via-night/80 to-transparent p-7 pt-24"><h3 className="text-2xl font-medium">1. Show</h3><p className="mt-1 text-white/85">A person does the task in front of a camera.</p></div>
          </article>
          <article className="rise relative min-h-[380px] overflow-hidden rounded-3xl text-white lg:col-span-3">
            <Photo name="kitchen" alt="Hands whisk eggs in a glass bowl; a grid shows how the AI divides the picture" sizes="(min-width:1024px) 560px, 100vw" className="absolute inset-0 h-full w-full" />
            <div className="patches absolute inset-0" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night via-night/80 to-transparent p-7 pt-24"><h3 className="text-2xl font-medium">2. See</h3><p className="mt-1 text-white/85">A Vision Transformer cuts each picture into 256 small squares and works out how they belong together: hand, whisk, bowl, egg.</p></div>
          </article>
          <article className="rise rounded-3xl border border-line bg-white p-7 lg:col-span-4">
            <h3 className="text-2xl font-medium">3. Understand</h3><p className="mt-1 text-muted">Pictures become steps with a start and an end, using only what has happened so far.</p>
            <div className="mt-6 space-y-2.5">{([["Pour egg", 0, 17, 0], ["Stir", 19, 14, 0], ["Add salsa", 35, 18, 1], ["Microwave", 55, 25, 0], ["Cut bread", 82, 18, 0]] as const).map(([t, a, w, e]) => <div key={t} className="grid grid-cols-[96px_1fr] items-center gap-3 text-[15px]"><span>{t}</span><span className="relative h-6 rounded-md bg-paper"><span className={`absolute inset-y-0 rounded-md ${e ? "bg-amber" : "bg-steel"}`} style={{ left: `${a}%`, width: `${w}%` }} /></span></div>)}</div>
            <p className="mt-4 text-sm text-muted">Illustration of a report.</p>
          </article>
          <article className="rise flex flex-col rounded-3xl bg-amber p-7 text-navy lg:col-span-2">
            <h3 className="text-2xl font-medium">4. Correct</h3><p className="mt-1">You get the mistake and the reason, not only a red light.</p>
            <p className="mt-auto pt-10 font-display text-2xl leading-snug">“Salsa was added too early. The egg has to be cooked first.”</p>
          </article>
        </div>
      </section>

      <section id="try" className="mt-32 bg-navy py-24 text-white">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="max-w-2xl text-4xl font-medium leading-tight md:text-5xl">Make a mistake. See if it notices.</h2>
          <p className="mb-9 mt-4 max-w-2xl text-lg text-white/75">Change the order of this egg recipe, or remove a step. The answer updates right away.</p>
          <Demo />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-28">
        <h2 className="max-w-3xl text-4xl font-medium leading-tight md:text-5xl">Good teaching helps people, and it can help robots</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {([["kitchen", "Hands whisking eggs in a glass bowl", "For people", ["Practise a new task and get feedback on every step", "Notice the step you always forget", "Trainers can review the moments that matter first", "Every answer has a reason, so you can disagree with it"]],
            ["arm", "A white robot arm in a bright laboratory", "For robots", ["Learn the order of a task from human video, without hand-written code", "Check their own work before the next step", "Tell people in plain words what went wrong", "Accept different correct orders, as people do"]]] as const).map(([p, alt, t, L]) => (
            <article key={t} className="rise overflow-hidden rounded-3xl border border-line bg-white">
              <Photo name={p} alt={alt} sizes="(min-width:768px) 560px, 100vw" className="aspect-[16/9] w-full" />
              <div className="p-7"><h3 className="text-3xl font-medium">{t}</h3><ul className="mt-4 divide-y divide-line">{L.map((x) => <li key={x} className="py-3">{x}</li>)}</ul></div>
            </article>))}
        </div>
        <p className="mt-5 max-w-3xl text-muted">Today PRISM checks videos of people cooking. Use with robots, in factories, labs or clinics is the goal and has not been tested.</p>
      </section>

      <section id="future" className="mt-32 overflow-hidden bg-night text-white">
        <div className="mx-auto grid max-w-6xl lg:grid-cols-2">
          <div className="relative min-h-[440px] lg:min-h-[720px]">
            <div className="absolute inset-0 overflow-hidden lg:left-[calc(min(0px,576px-50vw))]"><Photo name="glasses" alt="A woman looks through smart glasses with a small display" sizes="(min-width:1024px) 900px, 160vw" className="h-full w-full object-[50%_38%]" /></div>
            <div className="absolute inset-0 bg-gradient-to-t from-night via-transparent to-transparent lg:left-[calc(min(0px,576px-50vw))] lg:bg-gradient-to-l" />
            <div className="absolute bottom-10 left-5 space-y-3 font-display lg:bottom-24 lg:left-0">
              <p className="w-fit rounded-xl bg-white/90 px-4 py-3 text-navy"><span className="block text-sm text-muted">Next step</span>Pour the egg</p>
              <p className="w-fit rounded-xl bg-amber px-4 py-3 text-navy"><span className="block text-sm">Wait</span>The cup is not coated yet</p>
            </div>
          </div>
          <div className="px-5 py-20 lg:self-center lg:pl-14">
            <Tag dark>The future, not built yet</Tag>
            <h2 className="mt-5 text-4xl font-medium leading-tight md:text-5xl">A teacher inside your glasses</h2>
            <p className="mt-5 text-lg text-white/75">PRISM already learns from videos filmed at eye level. Smart glasses see the same view, so the same idea could guide you while you work.</p>
            <ol className="mt-9 space-y-7 border-l border-white/25 pl-7">
              {[["Today", "Check a finished video, or a camera, in the browser."], ["Next", "Live coaching in smart glasses: the next step before you, and a warning before the mistake."], ["Later", "You wear the glasses and do the task. A robot learns from your view, tries it, and checks itself."]].map(([t, d], i) => <li key={t} className="relative"><span className={`absolute -left-[34px] top-1.5 size-3 rounded-full ${i ? "border-2 border-violet bg-night" : "bg-amber"}`} /><b className="font-display text-2xl font-medium">{t}</b><p className="mt-1 text-white/80">{d}</p></li>)}
            </ol>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-28">
        <h2 className="max-w-3xl text-4xl font-medium leading-tight md:text-5xl">What it can do today, honestly</h2>
        <dl className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {[["87", "real cooking videos, 48 of them with mistakes"], [`${m.DetOrder}%`, "score for spotting wrong order when the steps are already known (50% is guessing)"], [`${m.TASAccFin}%`, "of video moments get the right step. This is the weak point"], [`${m.EAUC}%`, "score when everything is automatic, close to guessing"]].map(([n, t]) => <div key={n} className="flex flex-col-reverse justify-end border-t-2 border-navy pt-4"><dd className="mt-2 text-muted">{t}</dd><dt className="font-display text-5xl font-medium">{n}</dt></div>)}
        </dl>
        <p className="mt-8 max-w-2xl text-lg">So treat every alert as a hint to look again, not as a verdict. <Link href="/research" className="font-medium text-steel underline underline-offset-4">Read the full research</Link></p>
      </section>

      <section className="dusk mt-24 px-5 pb-28 pt-40 text-center">
        <h2 className="mx-auto max-w-3xl text-4xl font-medium text-white leading-tight md:text-6xl">Teach by showing. Start with one video.</h2>
        <p className="mx-auto mt-5 max-w-xl text-lg text-white/90">Free, private and ready in your browser.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3"><Cta href="/analyze">Check a video free</Cta></div>
      </section>
    </main>
  );
}
