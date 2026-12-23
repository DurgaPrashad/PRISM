/// <reference lib="webworker" />
import * as ort from "onnxruntime-web/wasm";
import { analyse, evidence } from "./engine";
import type { ModelInfo } from "./types";

export const ENCODER_URL = "https://huggingface.co/Xenova/dinov2-small/resolve/main/onnx/model_quantized.onnx";
const MU = [0.485, 0.456, 0.406], SD = [0.229, 0.224, 0.225], N = 224;
let enc: ort.InferenceSession, head: ort.InferenceSession, info: ModelInfo;
let feats: Float32Array[] = [], frames: Uint8ClampedArray[] = [], ms: number[] = [];

async function cached(url: string, onp: (p: number) => void) {
  const c = await caches.open("prism-v1").catch(() => null);
  const hit = await c?.match(url);
  if (hit) return new Uint8Array(await hit.arrayBuffer());
  const r = await fetch(url);
  if (!r.ok || !r.body) throw new Error(`Model download failed (HTTP ${r.status})`);
  const total = Number(r.headers.get("content-length")) || 24.5e6;
  const rd = r.body.getReader(), parts: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value); got += value.length; onp(Math.min(got / total, 1));
  }
  const buf = new Uint8Array(got);
  let o = 0;
  for (const p of parts) { buf.set(p, o); o += p.length; }
  await c?.put(url, new Response(buf)).catch(() => {});
  return buf;
}

async function encode(px: Uint8ClampedArray) {
  const x = new Float32Array(3 * N * N);
  for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) x[c * N * N + i] = (px[i * 4 + c] / 255 - MU[c]) / SD[c];
  const out = await enc.run({ pixel_values: new ort.Tensor("float32", x, [1, 3, N, N]) });
  return out.last_hidden_state.data as Float32Array; // 257 x 384
}

const rows = (t: ort.Tensor) => {
  const d = t.data as Float32Array, w = t.dims[2];
  return Array.from({ length: t.dims[1] }, (_, i) => Array.from(d.subarray(i * w, (i + 1) * w)));
};

async function run(task: string, source: string) {
  const T = feats.length, x = new Float32Array(T * 768);
  feats.forEach((f, i) => x.set(f, i * 768));
  const o = await head.run({ x: new ort.Tensor("float32", x, [1, T, 768]) });
  const a = analyse(info, task, rows(o.step), rows(o.next), rows(o.z), rows(o.task), source);
  a.msPerFrame = ms.reduce((p, q) => p + q, 0) / ms.length;
  return a;
}

self.onmessage = async (e: MessageEvent) => {
  const m = e.data;
  try {
    if (m.type === "init") {
      ort.env.wasm.wasmPaths = m.origin + "/ort/";
      ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;
      info = await (await fetch(m.origin + "/data/model.json")).json();
      const h = await cached(m.origin + "/models/prism_head.onnx?v=" + info.head, () => {});
      head = await ort.InferenceSession.create(h);
      const b = await cached(ENCODER_URL, (p) => postMessage({ type: "progress", p }));
      enc = await ort.InferenceSession.create(b);
      postMessage({ type: "ready", threads: ort.env.wasm.numThreads });
    } else if (m.type === "reset") {
      feats = []; frames = []; ms = [];
    } else if (m.type === "frame") {
      const t0 = performance.now();
      const h = await encode(m.px);
      const f = new Float32Array(768);
      f.set(h.subarray(0, 384));
      for (let p = 1; p < 257; p++) for (let i = 0; i < 384; i++) f[384 + i] += h[p * 384 + i] / 256;
      ms.push(performance.now() - t0);
      feats.push(f); frames.push(m.px);
      postMessage({ type: "frame", n: feats.length, ms: ms.at(-1) });
      if (m.run) postMessage({ type: "analysis", a: await run(m.task, m.source), final: !!m.final });
    } else if (m.type === "finish") {
      postMessage({ type: "analysis", a: await run(m.task, m.source), final: true });
    } else if (m.type === "evidence") {
      const g = info.graphs.find((q) => q.task === m.task)!;
      const h = await encode(frames[m.frame]);
      postMessage({ type: "evidence", frame: m.frame, map: evidence(info, g.offset + m.label - 1, h.subarray(384)) });
    }
  } catch (err) {
    postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
  }
};
