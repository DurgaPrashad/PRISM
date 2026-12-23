# API

Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT).

Base URL `http://localhost:8000`. Interactive version at `/docs`.

| Method and path | Purpose |
|---|---|
| `GET /health` | Status, whether the head is loaded and the encoder downloaded |
| `GET /procedures` | The five recipes, their steps and prerequisites |
| `GET /config` | ViT backbone, score weights, alarm limit, decoder costs, upload limit |
| `POST /analyze` | Form fields `file` (MP4, MOV, WebM, MKV, AVI) and optional `task`. Returns `202` with a job id. Without `task` the activity is recognized first, which is unreliable |
| `GET /jobs/{id}` | `queued`, `running` (with `frames`), `done` (with `result`) or `failed` (with `error`) |

Errors: `413` too large, `415` wrong type, `422` empty file or unknown procedure, `404` unknown job, `503` model not loaded.

## Result
```json
{
  "task": "Ramen", "dt": 2.0, "frames": 240, "tau": 0.81,
  "segments": [{
    "name": "...", "start": 12, "end": 31, "confidence": 0.64, "expected": "...",
    "terms": {"sequence": 0.93, "prototype": 0.41, "transition": 1.0},
    "score": 0.88, "alarm": true, "category": "Out of order", "unmet": ["..."],
    "explanation": "..."
  }],
  "missing": ["..."], "activity": [{"task": "Ramen", "p": 0.7}], "next": [{"name": "...", "p": 0.4}],
  "online": [0, 0, 3], "final": [0, 3, 3], "conf": [0.5, 0.6, 0.7]
}
```
`start` and `end` are frame indices. Multiply by `dt` for seconds. The numbers above only show the format.

`category` is `Acceptable`, `Out of order`, `Repeated step` or `Wrong action`. Omitted steps are listed in `missing`.

## Settings
`PRISM_MAX_MB` (300), `PRISM_CORS` (`http://localhost:3000`), `PRISM_BACKBONE` (`dinov2-small`), `PRISM_ENCODER` (path of the ViT weights). See `.env.example`.
