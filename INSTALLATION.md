# Installation

Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT).

Needs Node.js 20 or newer for the website, Python 3.10 or newer for the API. No GPU.

## Website
```bash
cd frontend
npm install
npm run dev        # development, http://localhost:3000
npm run build && npm start   # production build
```
`npm run dev` copies the WebAssembly runtime into `public/ort` first.

## API
```bash
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn backend.app:app --port 8000
```
The first analysis downloads the vision transformer (24 MB) to `models/dinov2_small_int8.onnx`.

## One video from the command line
```bash
python scripts/infer_video.py --sample
```

## Training
```bash
pip install -r requirements-train.txt
```

## Problems
| Symptom | Fix |
|---|---|
| "This video cannot be decoded" | Convert it: `ffmpeg -i in.mov -c:v libx264 -an out.mp4` |
| Model download fails | Check that huggingface.co is reachable, then reload |
| Port in use | `npm run dev -- -p 3001` or `--port 8001` |
| Analysis is slow | Use a Chromium-based browser. It allows several threads |
