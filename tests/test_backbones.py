import numpy as np
import pytest

from prism.backbones import BACKBONES, DEFAULT, ViTBackbone, build_backbone, clip_indices
from prism.engine import Engine


def test_every_backbone_is_a_vision_transformer():
    assert DEFAULT == "dinov2-small" and set(BACKBONES) == {"dinov2-small", "timesformer", "videomae"}
    assert all(issubclass(b, ViTBackbone) and b.dim == 768 for b in BACKBONES.values())


def test_unknown_backbone_is_rejected():
    with pytest.raises(ValueError):
        build_backbone("resnet50")


def test_clips_never_look_ahead():
    for n in (1, 8, 16):
        for t in (0, 2, 10):
            i = clip_indices(t, n, 30)
            assert len(i) == n and max(i) == i[-1] == t * 30 and i == sorted(i) and min(i) >= 0


@pytest.mark.parametrize("n", [1, 8])
def test_frame_reader(tmp_path, n):
    import cv2
    p = str(tmp_path / "v.mp4")
    w = cv2.VideoWriter(p, cv2.VideoWriter_fourcc(*"mp4v"), 10, (320, 180))
    for i in range(100):
        w.write(np.full((180, 320, 3), i * 2, np.uint8))
    w.release()
    C = list(Engine.frames(p, n))
    assert len(C) == 5 and C[0].shape == (n, 224, 224, 3)
    assert [round(c[-1].mean() / 2) for c in C] == pytest.approx([0, 20, 40, 60, 80], abs=2)
    assert all(c[0].mean() <= c[-1].mean() + 1 for c in C)
