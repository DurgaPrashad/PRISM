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
