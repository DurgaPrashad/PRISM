export type Graph = { task: string; steps: number[]; desc: string[]; pred: number[][]; repeatable: number[]; offset: number };
export type ModelInfo = {
  head: string; // hash of prism_head.onnx, used as cache key
  graphs: Graph[]; protos: Record<string, number[][]>; dirs: Record<string, number[]>; patchMu: number[]; patchSd: number[];
  lambda: number[]; calSeq: number[]; calProto: number[]; tau: number; alpha: number;
  decode: { kappa: number; rho_o: number; rho_r: number; beam: number; topk: number };
};
export type Segment = {
  label: number; start: number; end: number; name: string; confidence: number; expected: string; expectedLabel: number;
  terms: { sequence: number; prototype: number; transition: number }; score: number; alarm: boolean;
  category: string; unmet: string[]; late: boolean; repeat: boolean; explanation: string;
};
export type Analysis = {
  task: string; dt: number; frames: number; online: number[]; final: number[]; conf: number[]; segments: Segment[]; missing: string[];
  activity: { task: string; p: number }[]; next: { name: string; p: number }[]; tau: number; source: string; msPerFrame?: number;
  truth?: { name: string; start: number; end: number; errors: string[] }[]; truthMissing?: string[]; accuracy?: number;
};
