import type { ReactNode } from "react";
import { Card, Page, Table } from "@/components/ui";
import { REPO, TOPIC } from "@/lib/site";
import r from "@/public/data/results.json";

const S: [string, string][] = [["problem", "Problem"], ["architecture", "Architecture"], ["method", "Method"], ["data", "Data"], ["results", "Results"], ["limits", "Limits"], ["related", "Related work"]];
const Sec = ({ id, children }: { id: string; children: ReactNode }) => <section id={id} className="pt-14"><h2 className="mb-4 text-3xl font-medium">{S.find(([k]) => k === id)![1]}</h2>{children}</section>;
const Fig = ({ src, alt, cap }: { src: string; alt: string; cap: string }) => <figure className="rounded-2xl border border-line bg-white p-5"><img src={`/figures/${src}.svg`} alt={alt} className="w-full" loading="lazy" /><figcaption className="mt-3 text-[15px] text-muted">{cap}</figcaption></figure>;
const Eq = ({ children }: { children: ReactNode }) => <p className="my-3 overflow-x-auto rounded-lg bg-paper px-4 py-3 font-mono text-[15px]">{children}</p>;

export default function Research() {
  const m = r.macros as Record<string, string | number>;
  return (
    <Page title="Research" lead={`${TOPIC}. All the technical detail behind PRISM (Procedural Recognition and Intelligent Step Monitoring).`}>
      <div className="mt-8 lg:grid lg:grid-cols-[170px_minmax(0,1fr)] lg:gap-12">
        <nav aria-label="On this page" className="flex flex-wrap gap-x-5 gap-y-1 lg:sticky lg:top-28 lg:flex-col lg:self-start lg:pt-14">{S.map(([k, t]) => <a key={k} href={`#${k}`} className="py-1 text-muted hover:text-steel">{t}</a>)}</nav>
        <div className="min-w-0">
          <Sec id="problem">
            <p className="max-w-3xl">Given a video of a known procedure and its task graph, PRISM labels every moment with a step or background, decides whether each executed step is acceptable, names the kind of error and gives the reason. Only correct executions are used for training, because every possible mistake cannot be recorded in advance.</p>
            <div className="mt-6"><Fig src="reasoning" alt="Task graph and four example sequences: correct, out of order, omitted, repeated" cap="A task graph stores which steps must come first. Order, omission and repetition errors are read from it. A wrong action needs the image itself." /></div>
          </Sec>
          <Sec id="architecture">
            <Fig src="architecture" alt="PRISM architecture from video to explained alerts" cap="A frozen Vision Transformer describes each frame. A small causal transformer turns frames into activity, step and next step. A beam filter combines them with the task graph." />
            <div className="mt-6"><Table head={["Part", "Parameters", "Size", "CPU time per frame"]} rows={r.eff} /></div>
            <p className="mt-3 text-[15px] text-muted">Measured with {m.Threads} CPU threads and no GPU. On the website both networks run in the browser with ONNX Runtime Web, at about 0.3 s per frame in our test. One frame covers 2 s of video.</p>
          </Sec>
          <Sec id="method">
            <div className="space-y-6">
              <Card title="1. Vision Transformer features"><p>One frame every 2 seconds is resized to 224 × 224 and split into 256 patches of 14 × 14 pixels. DINOv2 ViT-S/14 relates them with self-attention over 12 layers. The class token and the patch average give 768 values per frame. The weights stay frozen. TimeSformer and VideoMAE can be selected for feature extraction in the Python code.</p><Eq>Attention(Q, K, V) = softmax(QKᵀ / √d) V</Eq></Card>
              <div className="grid gap-6 md:grid-cols-2">
                <Card title="2. Causal temporal transformer"><p>Two layers, four heads, width 128. Each frame sees itself and the 63 frames before it, never the future. Nearby frames weigh more (ALiBi). Outputs: activity, current step, next step and an embedding for the prototypes.</p><Eq>L = step + 0.15 smooth + 0.5 next + 0.2 activity</Eq></Card>
                <Fig src="causal_attention" alt="Attention pattern limited to past frames" cap="The future is masked, so the model can run while the task is happening." />
              </div>
              <Card title="3. Task graph as a soft constraint"><p>A beam filter keeps the 32 best step sequences. Starting a step without its prerequisite, or repeating one that is never repeated, costs a penalty but stays possible. A hard constraint would hide exactly the mistakes we look for.</p><Eq>score ← score + log p(step) − [change] · (κ + ρ·unmet + ρ·repeated)</Eq><p>If B is done before A, B is early and A is late. PRISM marks both. On annotated steps of 24 recipes this late-step rule raises the F1 score for order errors from {m.SymEarly}% to {m.SymLate}%.</p></Card>
              <div className="grid gap-6 md:grid-cols-2">
                <Card title="4. Error score and limit"><p>S is the next-step surprise, D the distance to prototypes of correct executions, V the graph violation. S and D are ranked against correct videos. Weights chosen on development videos: {m.LamA}, {m.LamB} and {m.LamC}.</p><Eq>A = λ₁φ₁(S) + λ₂φ₂(D) + λ₃V, alert if A ≥ τ</Eq><p>τ is a split-conformal quantile of correct videos, so the allowed false-alarm rate can be chosen. The website also shows every order violation, whatever its score.</p></Card>
                <Fig src="error_score" alt="Three error terms are calibrated, summed and compared with a conformal limit" cap="The explanation uses the same numbers as the decision." />
              </div>
            </div>
          </Sec>
          <Sec id="data">
            <p className="max-w-3xl">87 recordings ({m.Frames} frames) of five CaptainCook4D recipes with 56 steps: Microwave Egg Sandwich, Breakfast Burritos, Cucumber Raita, Ramen and Spiced Hot Chocolate. 39 are correct and 48 contain errors.</p>
            <ul className="mt-4 max-w-3xl list-disc space-y-2 pl-5"><li>Correct videos are split into {m.NFold} folds: three train, one sets the limit, one is tested.</li><li>Of the videos with errors, 15 choose settings and 33 are used for testing only.</li><li>Numbers are means over the folds.</li></ul>
          </Sec>
          <Sec id="results">
            <h3 className="mb-2 text-xl font-medium">Is a step wrong? (step times given)</h3>
            <Table head={["Score", "AUROC %", "AUPRC %", "Order errors", "Wrong actions"]} rows={r.det} bold={r.det.length - 1} />
            <p className="mt-3 max-w-3xl text-[15px] text-muted">{m.Base}% of test steps contain an error, so a random score has 50% AUROC and about {m.Base}% AUPRC. The PREGO-style and EgoPED-style rows re-implement the decision rule of those papers on our features. They are not the authors&apos; published results.</p>
            <h3 className="mb-2 mt-10 text-xl font-medium">Which step is it?</h3>
            <Table head={["Features and decoder", "Frame accuracy %", "Edit score", "F1@0.5"]} rows={r.tas} bold={r.tas.length - 1} />
            <h3 className="mb-2 mt-10 text-xl font-medium">What the numbers mean</h3>
            <ul className="max-w-3xl list-disc space-y-2 pl-5">
              <li>Order knowledge does most of the work. Alone it reaches {m.DetGraph}% AUROC, as much as the full score. The appearance term raises AUPRC from {m.DetGraphAP}% to {m.DetAP}%.</li>
              <li>With predicted steps, frame-level AUROC falls to {m.EAUC}%, only slightly better than chance. Step recognition is the bottleneck.</li>
              <li>With a requested false-alarm rate of 20%, {m.ConfFPR}% of the steps in unseen correct videos raise an alarm.</li>
              <li>Only {m.OmAP}% of the possibly skipped steps are real omissions, and {m.OmAR}% of the real ones are found.</li>
              <li>With perfect step recognition on all 24 recipes, the graph rules find omitted steps with {m.SymOm}% F1.</li>
            </ul>
          </Sec>
          <Sec id="limits">
            <ul className="max-w-3xl list-disc space-y-2 pl-5"><li>Five recipes and about {m.NTrain} training videos per fold. A new task needs correct videos and a task graph.</li><li>Wrong amounts, temperatures and cooking times are rarely visible at one frame every 2 seconds.</li><li>The activity is recognized in {m.ActAcc}% of cases, so the user selects the recipe.</li><li>EgoPER, Assembly101-O and Epic-tent-O were studied but not run.</li><li>Smart glasses and robots are future directions. Nothing on this site was tested on them.</li></ul>
          </Sec>
          <Sec id="related">
            <Table head={["Capability", "PREGO", "EgoPED", "GTG2Vid", "PRISM"]} rows={[["Works during the task", "yes", "no", "no", "yes"], ["Uses a task graph", "no", "no", "yes", "yes"], ["Checks appearance", "no", "yes", "yes", "yes"], ["Names an error category", "no", "no", "yes", "yes"], ["States a reason", "no", "no", "no", "yes"], ["Calibrated false-alarm rate", "no", "no", "no", "yes"]]} />
            <p className="mt-4">References are on the <a className="text-steel underline" href="/about">About page</a>. Code, paper source and result files are on <a className="text-steel underline" href={REPO}>GitHub</a>.</p>
          </Sec>
        </div>
      </div>
    </Page>
  );
}
