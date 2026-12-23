import numpy as np
import pytest

torch = pytest.importorskip("torch")
from prism.model import PrismHead


def test_temporal_transformer_never_uses_future_frames():
    m = PrismHead(56, 5).eval()
    x = torch.randn(1, 90, 768)
    y = x.clone(); y[:, 50:] = torch.randn(1, 40, 768)
    with torch.no_grad():
        for a, b in zip(m(x), m(y)):
            assert torch.allclose(a[:, :50], b[:, :50], atol=1e-5)


def test_window_limits_context():
    m = PrismHead(56, 5, layers=1, window=8, center=False).eval()
    x = torch.randn(1, 40, 768); y = x.clone(); y[:, :20] = 0
    with torch.no_grad():
        assert torch.allclose(m(x)[0][:, 30:], m(y)[0][:, 30:], atol=1e-5)


def test_parameter_count():
    assert sum(p.numel() for p in PrismHead(56, 5).parameters()) == 477687
