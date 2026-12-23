<p align="center"><img src="assets/logo/prism_logo.svg" alt="PRISM" width="360"></p>

# PRISM

**Intelligent human activity understanding and procedural error detection using vision transformers**

PRISM (Procedural Recognition and Intelligent Step Monitoring) watches a video of someone carrying out a procedure, recognizes each step, and points out steps that are missing, repeated, out of order or done unusually. It says why. It learns from correct executions only.

- **Live application:** {{LIVE}}
- **Research paper:** [paper/PRISM_Research_Paper.pdf](paper/PRISM_Research_Paper.pdf)
- **10-slide explanation:** [presentation/PRISM_Presentation.pdf](presentation/PRISM_Presentation.pdf)
- **Commands to run everything:** [documentation/PRISM_Commands.pdf](documentation/PRISM_Commands.pdf)

![Dashboard](assets/screenshots/dashboard.png)

## Architecture

![Architecture](assets/figures/architecture.png)

1. One frame every 2 seconds goes through a frozen **DINOv2 ViT-S/14** vision transformer.
2. A **causal temporal transformer** (0.48 M parameters) predicts the activity, the step, the next step and an embedding, using past frames only.
3. A **graph-constrained beam filter** combines step probabilities with the recipe's task graph. The graph is a soft constraint, so a wrong order can still be seen.
4. Each step gets an **error score** `A = l1*surprise + l2*prototype distance + l3*graph violation`. The limit is a conformal quantile computed on correct videos.
5. The **explanation** is built from the same numbers.

## Results

87 real recordings of five CaptainCook4D recipes, {{NFold}} folds, trained on correct videos only. Means over folds.

| Question | PRISM | Compared with |
|---|---|---|
| Is this step wrong? (known boundaries, AUROC) | **{{DetAUC}}%** | next-step mismatch as in PREGO {{DetPrego}}%, prototype threshold as in EgoPED {{DetEgoped}}% |
| of which order errors / execution errors | {{DetOrder}}% / {{DetExec}}% | chance 50% |
| Is this moment wrong? (fully automatic, AUROC) | {{EAUC}}% | chance 50% |
| Which step is it? (frame accuracy, end of video) | {{TASAccFin}}% | EgoVLP features {{TASAccEgo}}% |
| Missing steps, all 24 recipes, known steps (F1) | {{SymOm}}% | |

The comparison rows re-implement the decision rule of those papers on our features. They are not the authors' published numbers. See [EXPERIMENTS.md](EXPERIMENTS.md) for everything, including what does not work.

## Quick start

```bash
git clone https://github.com/DurgaPrashad/PRISM.git
cd PRISM/frontend
npm install
npm run dev
```

Open http://localhost:3000. The model runs inside the browser, so nothing else is needed. The vision transformer (24 MB) is downloaded once from Hugging Face.

### Optional: Python API

```bash
cd PRISM
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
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
```

## Tests

```bash
python -m pytest
cd frontend && npm test && npm run build
```

## Structure

```
prism/          core library: task graphs, temporal transformer, decoding, error scores, engine
backend/        FastAPI service
frontend/       Next.js website with in-browser inference
scripts/        feature extraction, experiments, export, figures, tables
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
- Execution errors (wrong amount, wrong tool) are close to undetected at this frame rate and with these features.
- Activity recognition across recipes reaches only {{ActAcc}}%. Choose the procedure yourself.
- Research prototype. Do not rely on it for safety.

## Future work

Higher frame rate around hands and objects, more procedures, other domains, and learned task graphs.

## Reference work

[PREGO](https://github.com/aleflabo/PREGO), [EgoPER](https://github.com/robert80203/EgoPER_official), [GTG2Vid](https://github.com/robert80203/GTG2Vid), [CaptainCook4D](https://captaincook4d.github.io/captain-cook/), [DINOv2](https://github.com/facebookresearch/dinov2), [TimeSformer](https://github.com/facebookresearch/TimeSformer), [VideoMAE](https://github.com/MCG-NJU/VideoMAE). Details in [research/REFERENCE_ANALYSIS.md](research/REFERENCE_ANALYSIS.md).

## Citation and license

See [CITATION.cff](CITATION.cff). Code: MIT. Third-party material: [NOTICE.md](NOTICE.md).
