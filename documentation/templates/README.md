<p align="center"><img src="assets/logo/prism_logo.svg" alt="PRISM" width="360"></p>

# PRISM

### Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT)

PRISM (Procedural Recognition and Intelligent Step Monitoring) watches a video of someone carrying out a procedure. A **Vision Transformer** reads the video, a **causal temporal transformer** recognizes the activity and each step, and a **task graph** exposes procedural errors: **omitted**, **out-of-order**, **repeated** and **wrong** actions. Every error comes with a reason. PRISM learns from correct executions only.

- **Live application:** {{LIVE}}
- **Research paper:** [paper/PRISM_Research_Paper.pdf](paper/PRISM_Research_Paper.pdf)
- **10-slide explanation:** [presentation/PRISM_Presentation.pdf](presentation/PRISM_Presentation.pdf)
- **Commands to run everything:** [documentation/PRISM_Commands.pdf](documentation/PRISM_Commands.pdf)

![Dashboard](assets/screenshots/dashboard.png)

## What it implements

| Part of the topic | Implementation | Code |
|---|---|---|
| Vision Transformer backbone | DINOv2 ViT-S/14 by default. TimeSformer and VideoMAE can be selected. There is no CNN | `prism/backbones.py` |
| Human activity understanding | Causal temporal transformer on the ViT embeddings: activity, current step, next step | `prism/model.py` |
| Procedural reasoning | Beam filter with the task graph as a soft constraint | `prism/decode.py`, `prism/graph.py` |
| Procedural error detection | Omitted, out of order, repeated, wrong action, with a calibrated limit | `prism/errors.py` |
| Complete pipeline | Video in, explained errors out | `prism/engine.py`, `scripts/infer_video.py` |

## Architecture

![Architecture](assets/figures/architecture.png)

1. One frame every 2 seconds goes through a frozen **DINOv2 ViT-S/14 Vision Transformer** and becomes a 768-value embedding.
2. A **causal temporal transformer** (0.48 M parameters) predicts the activity, the step, the next step and an embedding, using past frames only.
3. A **graph-constrained beam filter** combines step probabilities with the recipe's task graph. The graph is a soft constraint, so a wrong order can still be seen.
4. Each step gets an **error score** `A = l1*surprise + l2*prototype distance + l3*graph violation`. The limit is a conformal quantile computed on correct videos.
5. The **explanation** is built from the same numbers.

## Results

87 real recordings of five CaptainCook4D recipes, {{NFold}} folds, trained on correct videos only. Means over folds.

| Question | PRISM | Compared with |
|---|---|---|
| Is this step wrong? (known boundaries, AUROC) | **{{DetAUC}}%** | next-step mismatch as in PREGO {{DetPrego}}%, prototype threshold as in EgoPED {{DetEgoped}}% |
| the same, AUPRC | **{{DetAP}}%** | task graph alone {{DetGraphAP}}% (its AUROC, {{DetGraph}}%, equals the full score) |
| of which order errors / wrong actions (AUROC) | {{DetOrder}}% / {{DetExec}}% | chance 50% |
| False alarms on unseen correct videos, 20% allowed | {{ConfFPR}}% | |
| Is this moment wrong? (fully automatic, AUROC) | {{EAUC}}% | chance 50%: fully automatic detection is not solved |
| Which step is it? (frame accuracy, end of video) | {{TASAccFin}}% | EgoVLP features {{TASAccEgo}}% |
| Omitted steps, all 24 recipes, known steps (F1) | {{SymOm}}% | |

The comparison rows re-implement the decision rule of those papers on our features. They are not the authors' published numbers. See [EXPERIMENTS.md](EXPERIMENTS.md) for everything, including what does not work.

## Quick start

```bash
git clone https://github.com/DurgaPrashad/PRISM.git
cd PRISM/frontend
npm install
npm run dev
```

Open http://localhost:3000. The model runs inside the browser, so nothing else is needed. The vision transformer (24 MB) is downloaded once from Hugging Face.

### One video from the command line

```bash
cd PRISM
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python scripts/infer_video.py --sample                          # a real test recording
python scripts/infer_video.py --video my_video.mp4 --task Ramen
```

It prints the four stages: ViT embeddings, activity, executed steps, procedural errors. For the sample recording (shortened, `!` marks a flagged step):

```
{{SAMPLE_OUT}}
```

The real recording has two omitted steps. PRISM finds the missing cooking spray, misses the other one, and wrongly lists four steps that it failed to recognize.

### Python API

```bash
uvicorn backend.app:app --port 8000
```

```bash
curl -F "file=@my_video.mp4" -F "task=Ramen" http://localhost:8000/analyze
curl http://localhost:8000/jobs/JOB_ID
```

Interactive documentation: http://localhost:8000/docs. See [API_DOCUMENTATION.md](API_DOCUMENTATION.md).

## Train and evaluate

```bash
pip install -r requirements-train.txt
python scripts/extract_features.py features          # streams the videos, keeps features only
python scripts/run_experiments.py --feats features --name dinov2 --out results
python scripts/symbolic_benchmark.py
python scripts/export_deploy.py results/dinov2_fold0.pt features models
cp models/prism_head.onnx frontend/public/models/ && cp models/model.json frontend/public/data/
```

## Tests

```bash
python -m pytest
cd frontend && npm test && npm run build
```

All checks: [documentation/TEST_REPORT.md](documentation/TEST_REPORT.md). All changes: [documentation/CHANGES.md](documentation/CHANGES.md).

## Structure

```
prism/          core library: ViT backbones, temporal transformer, task graphs, decoding, error scores, engine
backend/        FastAPI service
frontend/       Next.js website with in-browser inference
scripts/        single-video inference, ViT feature extraction, experiments, export, figures, tables
datasets/       CaptainCook4D annotations and task graphs (MIT), no videos
models/         temporal head (int8 ONNX) and calibration data
results/        raw experiment outputs
paper/          LaTeX source and PDF
presentation/   slides
research/       analysis of the reference papers
tests/          Python tests, shared fixtures
```

## Limits

- Five recipes, about {{NTrain}} training videos per fold. A new procedure needs correct example videos and a task graph.
- Wrong actions with correct order (wrong amount, wrong tool) are close to undetected at this frame rate and with these features.
- Activity recognition across recipes reaches only {{ActAcc}}%. Choose the procedure yourself.
- Research prototype. Do not rely on it for safety.

## Future work

Higher frame rate around hands and objects, more procedures, other domains, and learned task graphs.

## Reference work

[PREGO](https://github.com/aleflabo/PREGO), [EgoPER](https://github.com/robert80203/EgoPER_official), [GTG2Vid](https://github.com/robert80203/GTG2Vid), [CaptainCook4D](https://captaincook4d.github.io/captain-cook/), [DINOv2](https://github.com/facebookresearch/dinov2), [TimeSformer](https://github.com/facebookresearch/TimeSformer), [VideoMAE](https://github.com/MCG-NJU/VideoMAE). Details in [research/REFERENCE_ANALYSIS.md](research/REFERENCE_ANALYSIS.md).

## Citation and license

See [CITATION.cff](CITATION.cff). Code: MIT. Third-party material: [NOTICE.md](NOTICE.md).
