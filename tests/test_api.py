"""API tests. The ViT encoder is replaced by a stub only where stated; the head and all reasoning are the real ones."""
import io
import time
from pathlib import Path

import numpy as np
import pytest

if not (Path("models/prism_head.onnx").exists() and Path("models/model.json").exists()):
    pytest.skip("model artefacts not present", allow_module_level=True)
from fastapi.testclient import TestClient

import backend.app as B


@pytest.fixture(scope="module")
def client():
    with TestClient(B.app) as c:
        yield c


def clip(tmp_path, sec=20):
    import cv2
    p = str(tmp_path / "v.mp4")
    w = cv2.VideoWriter(p, cv2.VideoWriter_fourcc(*"mp4v"), 10, (320, 180))
    for i in range(sec * 10):
        w.write(np.full((180, 320, 3), (i % 255, 90, 160), np.uint8))
    w.release()
    return p


def test_health(client):
    r = client.get("/health").json()
    assert r["status"] == "ok" and r["head_loaded"] and r["backbone"] == "dinov2-small"


def test_procedures_and_config(client):
    p = client.get("/procedures").json()
    assert len(p) == 5 and sum(len(x["steps"]) for x in p) == 56
    c = client.get("/config").json()
    assert abs(sum(c["lambda"]) - 1) < 1e-6 and c["tau"] > 0


@pytest.mark.parametrize("name,data,task,code", [("a.txt", b"x", None, 415), ("a.mp4", b"", None, 422), ("a.mp4", b"x", "Soup", 422)])
def test_upload_validation(client, name, data, task, code):
    assert client.post("/analyze", files={"file": (name, io.BytesIO(data))}, data={"task": task} if task else {}).status_code == code


def test_size_limit(client, monkeypatch):
    monkeypatch.setattr(B, "MAX_MB", 1)
    assert client.post("/analyze", files={"file": ("a.mp4", io.BytesIO(b"0" * (2 << 20)))}).status_code == 413


def test_unknown_job(client):
    assert client.get("/jobs/nope").status_code == 404


def wait(client, j):
    for _ in range(300):
        r = client.get(f"/jobs/{j}").json()
        if r["status"] in ("done", "failed"):
            return r
        time.sleep(0.1)
    raise TimeoutError


def test_job_flow_with_stub_encoder(client, monkeypatch, tmp_path):
    e = B.state["engine"]
    r = np.random.default_rng(0)
    monkeypatch.setattr(e, "load_encoder", lambda *a, **k: None)
    monkeypatch.setattr(e, "encode", lambda b: (r.normal(size=(len(b), 768)).astype("f4"), None))
    j = client.post("/analyze", files={"file": ("v.mp4", open(clip(tmp_path), "rb"))}, data={"task": "Ramen"})
    assert j.status_code == 202
    x = wait(client, j.json()["job"])
    assert x["status"] == "done" and x["result"]["frames"] == 10
    assert len(x["result"]["final"]) == 10 and x["result"]["task"] == "Ramen"


def test_corrupt_video_reports_failure(client, monkeypatch):
    monkeypatch.setattr(B.state["engine"], "load_encoder", lambda *a, **k: None)
    j = client.post("/analyze", files={"file": ("v.mp4", io.BytesIO(b"not a video"))}).json()
    assert wait(client, j["job"])["status"] == "failed"


def test_full_pipeline_real_encoder(client, tmp_path):
    e = B.state["engine"]
    if not e.backbone.ready:
        pytest.skip("ViT weights not downloaded")
    j = client.post("/analyze", files={"file": ("v.mp4", open(clip(tmp_path, 12), "rb"))})
    x = wait(client, j.json()["job"])
    assert x["status"] == "done", x
    assert abs(sum(a["p"] for a in x["result"]["activity"]) - 1) < 1e-3
