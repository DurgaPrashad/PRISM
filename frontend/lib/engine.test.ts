import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { analyse, cgbf, ecdf, runs } from "./engine.ts";
import type { Graph, ModelInfo } from "./types.ts";

const g: Graph = { task: "t", steps: [1, 2, 3, 4], desc: ["a-A", "b-B", "c-C", "d-D"], pred: [[], [], [0, 1], [2]], repeatable: [], offset: 1 };
const cfg = { kappa: 3, rho_o: 3, rho_r: 3, beam: 32, topk: 5 };
const emit = (seq: number[], n = 8, p = 0.97) => seq.flatMap((y) => Array.from({ length: n }, () => Array.from({ length: 5 }, (_, i) => Math.log(i === y ? p : (1 - p) / 4))));

test("strong evidence of a wrong order survives the soft graph constraint", () => {
  assert.deepEqual(runs(cgbf(emit([1, 3, 2, 4]), g, cfg).final).map((r) => r.label), [1, 3, 2, 4]);
});
test("online labels do not change when the future changes", () => {
  const a = emit([1, 2, 3, 4]), b = a.map((r, t) => (t < 12 ? r : r.map(() => Math.log(0.2))));
  assert.deepEqual(cgbf(a, g, cfg).online.slice(0, 12), cgbf(b, g, cfg).online.slice(0, 12));
});
test("ecdf", () => { assert.equal(ecdf([1, 2, 3], 2), 0.5); assert.equal(ecdf([1, 2, 3], 0), 0); });

// Parity with the Python engine on stored raw head outputs (scripts/make_parity_fixture.py)
test("browser engine equals Python engine", { skip: !existsSync("../tests/fixtures/parity.json") }, () => {
  const f = JSON.parse(readFileSync("../tests/fixtures/parity.json", "utf8"));
  const info: ModelInfo = JSON.parse(readFileSync("public/data/model.json", "utf8"));
  const r = analyse(info, f.task, f.step, f.next, f.z, f.act, "test");
  assert.deepEqual(r.final, f.expected.final);
  assert.deepEqual(r.online, f.expected.online);
  assert.equal(r.segments.length, f.expected.segments.length);
  r.segments.forEach((s, i) => {
    assert.ok(Math.abs(s.score - f.expected.segments[i].score) < 2e-3, `score ${i}`);
    assert.equal(s.explanation, f.expected.segments[i].explanation);
  });
  assert.deepEqual(r.missing, f.expected.missing);
});
