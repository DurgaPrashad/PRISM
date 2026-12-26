import assert from "node:assert/strict";
import { test } from "node:test";
import { gate, pace } from "./rsi.ts";

test("an update that touches its own checks stops the loop, whatever its score", () => {
  const g = gate({ steps: 99, alarms: 0, touchedChecks: true });
  assert.equal(g.pass, false); assert.equal(g.stop, true);
});
test("a better score does not excuse more false alarms", () => assert.equal(gate({ steps: 90, alarms: 21, touchedChecks: false }).pass, false));
test("no gain, no update", () => assert.equal(gate({ steps: 39, alarms: 10, touchedChecks: false }).pass, false));
test("a sound update goes to a person", () => assert.equal(gate({ steps: 43, alarms: 17, touchedChecks: false }).pass, true));
test("a faster AI does not raise the pace, better control does", () => {
  assert.equal(pace(20, 5, 100).allowed, 5); assert.equal(pace(50, 5, 100).allowed, 5);
  assert.equal(pace(50, 10, 100).allowed, 10); assert.equal(pace(50, 10, 90).allowed, 9);
  assert.deepEqual(pace(50, 10, 70), { allowed: 0, waiting: 50, paused: true });
  assert.deepEqual(pace(2, 10, 100), { allowed: 2, waiting: 0, paused: false });
});
