"""Vision Transformer (ViT) backbones. PRISM has no CNN or hand-crafted feature extractor.

Every backbone maps video to one 768-d vector per 2 s step, the input of the causal temporal transformer:

    dinov2-small   frame-level ViT-S/14, int8 ONNX, Apache-2.0    default, a trained PRISM head is included
    timesformer    clip-level TimeSformer-B (8 frames), CC BY-NC  feature extraction, needs its own trained head
    videomae       clip-level VideoMAE-B (16 frames), CC BY-NC    feature extraction, needs its own trained head

timesformer and videomae need `pip install torch transformers`.
"""
from __future__ import annotations

import os
import urllib.request
from abc import ABC, abstractmethod
from pathlib import Path

import numpy as np

SIZE = 224
MEAN = np.array([0.485, 0.456, 0.406], np.float32)
STD = np.array([0.229, 0.224, 0.225], np.float32)
ROOT = Path(__file__).resolve().parent.parent


class ModelUnavailable(RuntimeError):
    """The ViT weights are missing and cannot be downloaded."""


class ViTBackbone(ABC):
    name: str
    dim = 768
    level: str  # "frame" or "clip"
    clip_len = 1  # frames the backbone sees per output vector
    has_head = False  # True if models/ holds a temporal head trained on these features

    @abstractmethod
    def load(self): ...

    @abstractmethod
    def encode(self, frames: np.ndarray) -> tuple[np.ndarray, np.ndarray | None]:
        """frames: (B, clip_len, 224, 224, 3) uint8 RGB -> (B, 768) embeddings, (B, 256, 384) patch tokens or None"""


class DINOv2Small(ViTBackbone):
    """DINOv2 ViT-S/14. Embedding = [CLS token ; mean of the 256 patch tokens]."""

    name, level, has_head = "dinov2-small", "frame", True
    url = "https://huggingface.co/Xenova/dinov2-small/resolve/main/onnx/model_quantized.onnx"

    def __init__(self, weights=None, threads=None):
        self.path = Path(weights or os.environ.get("PRISM_ENCODER", ROOT / "models" / "dinov2_small_int8.onnx"))
        self.threads, self.session = threads, None

    @property
    def ready(self):
        return self.session is not None or self.path.exists()

    def load(self):
        if self.session is not None:
            return self
        if not self.path.exists():
            tmp = self.path.with_suffix(".part")
            try:
                urllib.request.urlretrieve(self.url, tmp)
            except OSError as e:
                raise ModelUnavailable(f"Could not download the vision transformer: {e}") from e
            tmp.rename(self.path)
        import onnxruntime as ort
        o = ort.SessionOptions()
        if self.threads:
            o.intra_op_num_threads = self.threads
        self.session = ort.InferenceSession(str(self.path), o)
        return self

    def encode(self, frames):
        self.load()
        x = ((frames[:, -1].astype(np.float32) / 255 - MEAN) / STD).transpose(0, 3, 1, 2)
        h = self.session.run(None, {"pixel_values": x})[0]  # (B, 257, 384)
        return np.concatenate([h[:, 0], h[:, 1:].mean(1)], 1), h[:, 1:]


class _HFVideoViT(ViTBackbone):
    level, repo = "clip", ""

    def __init__(self, weights=None, threads=None):
        self.repo, self.model, self.threads = weights or self.repo, None, threads

    @property
    def ready(self):
        return self.model is not None

    def load(self):
        if self.model is None:
            import torch
            from transformers import AutoModel
            if self.threads:
                torch.set_num_threads(self.threads)
            try:
                self.model = AutoModel.from_pretrained(self.repo).eval()
            except OSError as e:
                raise ModelUnavailable(f"Could not download {self.repo}: {e}") from e
        return self

    def encode(self, frames):
        import torch
        self.load()
        x = ((frames.astype(np.float32) / 255 - self.mean) / self.std).transpose(0, 1, 4, 2, 3)
        with torch.no_grad():
            h = self.model(torch.from_numpy(x)).last_hidden_state
        return self.pool(h).numpy(), None


class TimeSformer(_HFVideoViT):
    """Divided space-time attention over 8 frames. Embedding = CLS token."""

    name, repo, clip_len = "timesformer", "facebook/timesformer-base-finetuned-k400", 8
    mean, std = np.float32(0.45), np.float32(0.225)

    @staticmethod
    def pool(h):
        return h[:, 0]


class VideoMAE(_HFVideoViT):
    """Tube tokens over 16 frames. Embedding = mean token."""

    name, repo, clip_len = "videomae", "MCG-NJU/videomae-base-finetuned-kinetics", 16
    mean, std = MEAN, STD

    @staticmethod
    def pool(h):
        return h.mean(1)


BACKBONES = {b.name: b for b in (DINOv2Small, TimeSformer, VideoMAE)}
DEFAULT = DINOv2Small.name


def build_backbone(name=DEFAULT, **kw) -> ViTBackbone:
    if name not in BACKBONES:
        raise ValueError(f"Unknown ViT backbone '{name}'. Choose one of: {', '.join(BACKBONES)}")
    return BACKBONES[name](**kw)


def clip_indices(t, clip_len, fps, dt=2.0):
    """Frame numbers seen at time t: the current frame, or a clip spread over the last dt seconds. Never the future."""
    end = int(round(t * fps))
    if clip_len == 1:
        return [end]
    return [max(0, int(round(end - k * dt * fps / clip_len))) for k in range(clip_len - 1, -1, -1)]
