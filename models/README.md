# models/

| File | Content |
|---|---|
| `prism_head.onnx` | Causal temporal transformer on 768-value ViT embeddings (int8) |
| `model.json` | Task graphs, normal prototypes, calibration values, score weights, alarm limit |
| `dinov2_small_int8.onnx` | DINOv2 ViT-S/14 weights. Downloaded on first use, not stored in Git |

The visual backbone is always a Vision Transformer, see `prism/backbones.py`. `dinov2-small` is the only backbone with a trained head here.
