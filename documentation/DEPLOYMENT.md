# Deployment of PRISM

Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT).

```
visitor's browser --- Vercel (static Next.js site, temporal head 0.6 MB)
        |------------ Hugging Face (DINOv2 encoder 24 MB, cached in the browser; example videos)
```

There is no inference server. The transformer runs in a Web Worker with ONNX Runtime WebAssembly, so there is no GPU cost and no video upload. Limits: 300 MB per file, formats the browser can decode, speed depends on the visitor's computer.

## Vercel
Import the repository, set **Root Directory** to `frontend`, keep the Next.js defaults. No environment variables are needed.

```bash
cd frontend && npx vercel --prod
```

## API (optional)
The FastAPI service is for scripts and integration. Any host with 2 CPU cores and 1 GB of memory works:
```bash
uvicorn backend.app:app --host 0.0.0.0 --port 8000
```
Put it behind HTTPS and authentication before exposing it. It has neither.
