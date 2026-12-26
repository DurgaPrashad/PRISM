# Changes in version 1.1

Refactor so that the repository explicitly implements **intelligent human activity understanding and procedural error detection using Vision Transformers**. What already worked was kept: task graphs, causal temporal transformer, graph-constrained beam filter, conformal limit, API and website design.

## 1. Vision Transformer backbone
| Change | Files |
|---|---|
| New backbone module: `ViTBackbone` with DINOv2 ViT-S/14 (default), TimeSformer-B and VideoMAE-B, selected with `PRISM_BACKBONE` or a command-line argument | `prism/backbones.py` |
| Extraction and engine use only this module. There is no CNN or other non-ViT extractor. The earlier code used DINOv2 too, but hard-coded | `prism/engine.py`, `scripts/extract_features.py` |
| Cost of all three backbones measured | `scripts/efficiency.py`, `results/efficiency.json` |

TimeSformer and VideoMAE extract features only. No PRISM head was trained on them.

## 2. Procedural reasoning on ViT embeddings
| Change | Files |
|---|---|
| One explicit pipeline: extract embeddings, temporal transformer, task graph, errors | `prism/engine.py` |
| Error names now follow the topic: out of order, repeated, wrong action, omitted | `prism/errors.py`, `frontend/lib/engine.ts` |
| Omission check with its own measurement, reported as "possibly omitted" because precision is low | `scripts/omission_benchmark.py`, `results/omission_dinov2.json` |

## 3. Names and metadata
| Change | Files |
|---|---|
| Topic phrase in title and introduction | `README.md`, all guides, `CITATION.cff`, `prism/__init__.py` |
| Paper title, objectives, backbone comparison and omission table | `paper/` |
| Page titles, home page, research page and footer | `frontend/app/` |
| README, model card and experiments are generated from the result files | `scripts/render_docs.py`, `documentation/templates/` |

## 4. Runnable script
`scripts/infer_video.py` runs the whole pipeline on one video. `--sample` downloads a real test recording.

## 5. Fixes
| Problem | Fix |
|---|---|
| The website shipped an early version of the temporal head, so live results were wrong | Trained head deployed, model cache versioned by its hash, `tests/test_artifacts.py` compares both copies |
| Home page crashed on shared constants, and overflowed on phones | `frontend/lib/site.ts`, layout |
| Vercel returned 404 because the framework was not detected | `frontend/vercel.json` |
| Text in the diagrams was too small in print | `scripts/make_diagrams.py` redrawn |

## 6. Added
Research paper source (LaTeX), presentation source, command guide (HTML), test report, live website screenshot, `scripts/build_paper.sh`.

## 7. Removed
PDF and PowerPoint files are no longer stored in the repository. The scripts in `scripts/` and `presentation/` build them locally, and `.gitignore` excludes them.

# Changes in version 1.2: website redesign

| Change | Files |
|---|---|
| Home page explains the project in plain language: teach by showing, free video check, four steps, an interactive order demo, use for people and robots, future smart glasses (marked as not built) and measured results | `frontend/app/page.tsx`, `frontend/components/demo.tsx`, `frontend/components/free-check.tsx` |
| Video check in three steps with drag and drop, the plain-language result first and scores under "Technical details". `/analyze?example=<id>` opens a stored example | `frontend/app/analyze/page.tsx`, `frontend/components/drop.tsx` |
| Clear message when no step was recognized, instead of listing every step as skipped | `frontend/app/analyze/page.tsx` |
| Steps and mistakes reports linked by tabs | `frontend/app/activity/`, `frontend/app/errors/` |
| Technical detail collected on the research page: problem, architecture, method, data, results, limits | `frontend/app/research/page.tsx` |
| New colours, type and responsive layout. Photos from Unsplash, credited in the footer | `frontend/app/globals.css`, `frontend/lib/site.ts`, `NOTICE.md` |

The models, thresholds and results are unchanged.

# Changes in version 1.3: RSI page

| Change | Files |
|---|---|
| New page `/rsi` on planned recursive self-improvement: security rules, human approval of every update, how AI learns from AI, four research proposals with tests, related work and build plan. Marked as research that is not running yet | `frontend/app/rsi/page.tsx` |
| Two interactive examples of the planned rules (update approval, and speed limited by human control), with tests. They do not train a model | `frontend/lib/rsi.ts`, `frontend/lib/rsi.test.ts`, `frontend/components/rsi-demo.tsx` |

The models, thresholds and results are unchanged.
