import assert from "node:assert/strict";
import { leafCount, progress } from "../src/lib/turn.js";
assert.equal(leafCount, 25);
const state = (t) => Array.from({ length: 25 }, (_, i) => progress(t, i));
[5, 12, 18, 25, 20, 13, 7, 0].forEach((count, k) => {
  for (const t of [4, 6, 7.99])
    assert.deepEqual(
      state(k * 8 + t),
      Array.from({ length: 25 }, (_, i) => Number(i < count)),
    );
  assert.ok(state(k * 8 + 0.6).some((f) => f > 0 && f < 1));
});
assert.deepEqual(state(0), state(64));
console.log("25 leaves, four pauses in each direction and loop verified");
