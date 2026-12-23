import { Page } from "@/components/ui";
import { REPO } from "@/lib/site";
const REF: [string, string][] = [
  ["PREGO: Online Mistake Detection in Procedural Egocentric Videos, CVPR 2024", "https://github.com/aleflabo/PREGO"],
  ["Error Detection in Egocentric Procedural Task Videos (EgoPER), CVPR 2024", "https://github.com/robert80203/EgoPER_official"],
  ["Error Recognition in Procedural Videos using Generalized Task Graph, ICCV 2025", "https://github.com/robert80203/GTG2Vid"],
  ["CaptainCook4D: A Dataset for Understanding Errors in Procedural Activities, NeurIPS 2024", "https://captaincook4d.github.io/captain-cook/"],
  ["DINOv2: Learning Robust Visual Features without Supervision, TMLR 2024", "https://github.com/facebookresearch/dinov2"],
  ["TimeSformer: Is Space-Time Attention All You Need for Video Understanding?, ICML 2021", "https://github.com/facebookresearch/TimeSformer"],
  ["VideoMAE, NeurIPS 2022", "https://github.com/MCG-NJU/VideoMAE"],
];
const H = ({ children }: { children: string }) => <h2 className="mt-10 text-2xl font-semibold">{children}</h2>;
export default function About() {
  return (
    <Page title="About PRISM" lead="Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT).">
      <div className="max-w-3xl">
        <H>Why it exists</H>
        <p className="mt-3">People skip, swap and rush steps. Most systems that recognize actions cannot say that an action was wrong, and systems that detect errors rarely say why. Recordings of every possible mistake cannot be collected, so PRISM learns what correct work looks like and measures how far a new video departs from it.</p>
        <H>What is new here</H>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>A causal decoder that treats the task graph as a soft constraint, so a wrong order can still be recognized instead of being corrected away.</li>
          <li>One error score that combines next-step surprise, distance from normal step prototypes and graph violations, with a threshold calibrated on normal videos only.</li>
          <li>Explanations built from the same quantities that produce the decision.</li>
          <li>A Vision Transformer pipeline small enough to run inside a web browser.</li>
        </ul>
        <p className="mt-3">The backbone, the dataset and the ideas of task graphs and step prototypes come from the published work listed below.</p>
        <H>Limits</H>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>Trained on a small number of correct videos of five recipes. Other procedures need new normal videos and a task graph.</li>
          <li>Wrong actions such as a wrong quantity are often invisible at one frame every two seconds, and detection of them is weak.</li>
          <li>The user has to choose the procedure. The highlighted regions show association, not cause.</li>
          <li>Do not use PRISM as the only safeguard in medical, industrial or other safety-critical work.</li>
        </ul>
        <H>References</H>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">{REF.map(([t, u]) => <li key={u}><a className="text-steel underline" href={u}>{t}</a></li>)}</ul>
        <p className="mt-6">Code, paper source and test report are in the <a className="text-steel underline" href={REPO}>GitHub repository</a>.</p>
      </div>
    </Page>
  );
}
