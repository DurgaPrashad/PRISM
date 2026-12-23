# Test report

Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT). Version 1.1, 23 December 2026.

| Check | Result |
|---|---|
| `python -m pytest`, without the encoder file | 28 passed, 1 skipped (the skipped test needs the downloaded Vision Transformer) |
| The Vision Transformer test, on a cloud machine with the real DINOv2 weights | Passed |
| `npm test`, includes the comparison of the Python and TypeScript engines on one fixture | 4 passed |
| `npm run typecheck`, `npm run build` | Passed |
| `tests/e2e/site_check.py`: all pages, desktop and phone width, console errors, one analysis with a stub encoder | Passed |
| `scripts/infer_video.py --sample` with the real encoder on a cloud machine | 235 embeddings, 109 ms each on that machine, 8 steps, 3 order alerts |
| Live website, full analysis of the same 7:49 recording in Chrome | Completed, about 0.3 s per frame. Same 8 steps in the same order as Python. Boundaries differ by up to about 34 s, because browsers decode and pick frames differently |
| Live website, explanation and evidence map for a flagged step | Shown |
| PowerPoint file validation | Passed |

## Not tested
- Camera input with a real camera.
- Safari and Firefox.
- Windows.
- Training on a GPU.
- Prediction accuracy with TimeSformer or VideoMAE. Only feature extraction and speed were run.

## Reminder
Passing software tests does not mean that the predictions are right. See [EXPERIMENTS.md](../EXPERIMENTS.md): fully automatic error detection is close to chance.
