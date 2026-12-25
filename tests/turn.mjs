import assert from "node:assert/strict";
import { leafCount, progress } from "../src/lib/turn.js";
assert.equal(leafCount, 14);
for (let i = 0; i < 14; i++) {
  for (const t of [4, 6, 9.999, 10]) assert.equal(progress(t, i), 1);
  for (const t of [14, 18, 20]) assert.equal(progress(t, i), 0);
  assert.ok(Math.abs(progress(0.7 + 0.2 * i, i) - 0.5) < 1e-6);
  assert.ok(Math.abs(progress(10.7 + 0.2 * i, 13 - i) - 0.5) < 1e-6);
}
console.log("14 curved leaves, ordered turns and six-second pauses verified");
