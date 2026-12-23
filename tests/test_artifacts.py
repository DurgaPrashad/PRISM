import hashlib
import json
from pathlib import Path


def test_website_and_backend_use_the_same_trained_model():
    a, b = Path("models"), Path("frontend/public")
    head = (a / "prism_head.onnx").read_bytes()
    assert head == (b / "models/prism_head.onnx").read_bytes()
    assert (a / "model.json").read_bytes() == (b / "data/model.json").read_bytes()
    assert json.loads((a / "model.json").read_text())["head"] == hashlib.sha256(head).hexdigest()[:12]
