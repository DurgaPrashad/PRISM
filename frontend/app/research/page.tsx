import { Card, Page, Table } from "@/components/ui";
import r from "@/public/data/results.json";

const H = ({ children }: { children: string }) => <h2 className="mb-3 mt-12 text-2xl font-semibold">{children}</h2>;
export default function Research() {
  const m = r.macros as Record<string, string | number>;
  return (
    <Page title="Research and methodology" lead="Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT).">
      <p className="mt-5"><a className="font-medium text-steel underline" href="/PRISM_Research_Paper.pdf">Full paper (PDF)</a> &nbsp; <a className="font-medium text-steel underline" href="/PRISM_Presentation.pdf">10-slide explanation (PDF)</a></p>
      <H>Architecture</H>
      <img src="/figures/architecture.svg" alt="PRISM architecture" className="w-full rounded-lg border border-line bg-white p-4" />
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card title="How a step is judged"><img src="/figures/error_score.svg" alt="Three error terms are calibrated, summed and compared with a conformal limit" className="w-full" /></Card>
        <Card title="How order is checked"><img src="/figures/reasoning.svg" alt="Task graph and four example sequences: correct, out of order, omitted, repeated" className="w-full" /></Card>
      </div>
      <H>Data and protocol</H>
      <p className="max-w-3xl">87 recordings ({m.Frames} frames at one frame every 2 seconds) of five CaptainCook4D recipes: Microwave Egg Sandwich, Breakfast Burritos, Cucumber Raita, Ramen and Spiced Hot Chocolate. Training uses correct videos only, in {m.NFold} folds with separate calibration videos. Error recordings are split into 15 for choosing settings and 33 for testing. Numbers are means over the folds.</p>
      <H>Is a step wrong?</H>
      <Table head={["Score", "AUROC %", "AUPRC %", "Order errors", "Wrong actions"]} rows={r.det} bold={r.det.length - 1} />
      <p className="mt-3 max-w-3xl text-sm text-muted">Step boundaries given. {m.Base}% of test steps contain an error, so a random score has 50% AUROC and about {m.Base}% AUPRC. The PREGO-style and EgoPED-style rows re-implement the decision rule of those papers on our features. They are not the authors&apos; published results.</p>
      <H>Which step is it?</H>
      <Table head={["Backbone and decoder", "Frame accuracy %", "Edit score", "F1@0.5"]} rows={r.tas} bold={r.tas.length - 1} />
      <H>Speed and size</H>
      <Table head={["Part", "Parameters", "Size", "CPU time per frame"]} rows={r.eff} />
      <H>What the numbers mean</H>
      <ul className="max-w-3xl list-disc space-y-2 pl-5">
        <li>Order knowledge does most of the work. Alone it reaches {m.DetGraph}% AUROC, as much as the full score. The appearance term raises AUPRC from {m.DetGraphAP}% to {m.DetAP}%.</li>
        <li>End to end, with predicted steps, frame-level AUROC falls to {m.EAUC}%, only slightly better than chance. Step recognition is the bottleneck, as PREGO also reported.</li>
        <li>Alarms are calibrated: with a requested false-alarm rate of 20%, {m.ConfFPR}% of the steps in unseen correct videos raise an alarm.</li>
        <li>Possibly omitted steps are mostly steps the model failed to recognize. Only {m.OmAP}% of them are real omissions, and {m.OmAR}% of the real ones are found.</li>
        <li>With perfect step recognition on all 24 recipes, the graph rules find omitted steps with {m.SymOm}% F1 and order errors with {m.SymLate}% F1.</li>
      </ul>
    </Page>
  );
}
