"""PRISM API: human activity understanding and procedural error detection using Vision Transformers.
 Run: uvicorn backend.app:app --port 8000"""
import logging
import os
import tempfile
import threading
import uuid
from collections import OrderedDict
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from prism import __version__
from prism.engine import DT, Engine, ModelUnavailable

MAX_MB = int(os.environ.get("PRISM_MAX_MB", 300))
ORIGINS = os.environ.get("PRISM_CORS", "http://localhost:3000").split(",")
SUFFIX = {".mp4", ".mov", ".webm", ".mkv", ".avi"}
log = logging.getLogger("prism")
state = {"engine": None, "error": None}
jobs: "OrderedDict[str, dict]" = OrderedDict()
lock = threading.Lock()
pool = ThreadPoolExecutor(1)  # one video at a time, the model is shared


@asynccontextmanager
async def life(_):
    try:
        state["engine"] = Engine(backbone=os.environ.get("PRISM_BACKBONE", "dinov2-small"))  # loaded once per process
    except Exception as e:  # keep serving /health with the reason
        state["error"] = str(e)
        log.exception("model loading failed")
    yield
    pool.shutdown(wait=False, cancel_futures=True)


app = FastAPI(title="PRISM API: activity understanding and procedural error detection using Vision Transformers", version=__version__, lifespan=life)
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=["GET", "POST"], allow_headers=["*"])


def engine() -> Engine:
    if state["engine"] is None:
        raise HTTPException(503, f"Model unavailable: {state['error']}")
    return state["engine"]


@app.get("/health")
def health():
    e = state["engine"]
    return {"status": "ok" if e else "model_unavailable", "version": __version__, "head_loaded": bool(e),
            "backbone": e.backbone.name if e else None, "encoder_ready": bool(e and e.backbone.ready), "error": state["error"]}


@app.get("/procedures")
def procedures():
    return [{"task": g.task, "steps": [{"id": i, "name": n, "requires": sorted(g.pred[i])} for i, n in enumerate(g.names)]} for g in engine().graphs.values()]


@app.get("/config")
def config():
    i = engine().info
    return {"backbone": {"name": engine().backbone.name, "type": "Vision Transformer", "level": engine().backbone.level, "dim": engine().backbone.dim}, "frame_interval_s": DT, "lambda": i["lambda"], "tau": i["tau"], "alpha": i["alpha"], "decode": i["decode"], "max_upload_mb": MAX_MB}


def _work(jid, path, task):
    j = jobs[jid]
    try:
        j["status"] = "running"
        j["result"] = engine().analyse_video(path, task, progress=lambda n: j.update(frames=n))
        j["status"] = "done"
    except (ValueError, ModelUnavailable) as e:
        j.update(status="failed", error=str(e))
    except Exception:
        log.exception("job %s failed", jid)
        j.update(status="failed", error="Internal error during analysis")
    finally:
        os.unlink(path)


@app.post("/analyze", status_code=202)
async def analyze(file: UploadFile = File(...), task: str | None = Form(None)):
    e = engine()
    if task and task not in e.graphs:
        raise HTTPException(422, f"Unknown procedure. Choose one of: {', '.join(e.graphs)}")
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in SUFFIX:
        raise HTTPException(415, f"Unsupported file type. Use one of: {', '.join(sorted(SUFFIX))}")
    fd, path = tempfile.mkstemp(suffix=ext)  # server-chosen name, the client name is never used as a path
    size = 0
    with os.fdopen(fd, "wb") as out:
        while chunk := await file.read(1 << 20):
            size += len(chunk)
            if size > MAX_MB << 20:
                break
            out.write(chunk)
    if size > MAX_MB << 20 or size == 0:
        os.unlink(path)
        raise HTTPException(413 if size else 422, f"File exceeds {MAX_MB} MB" if size else "The file is empty")
    jid = uuid.uuid4().hex
    with lock:
        jobs[jid] = {"status": "queued", "frames": 0}
        while len(jobs) > 100:
            jobs.popitem(last=False)
    pool.submit(_work, jid, path, task or None)
    return {"job": jid, "status_url": f"/jobs/{jid}"}


@app.get("/jobs/{jid}")
def job(jid: str):
    if jid not in jobs:
        raise HTTPException(404, "Unknown job")
    return jobs[jid]
