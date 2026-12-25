import assert from "node:assert/strict";
import { visibility } from "../src/lib/visibility.js";
const release = {
  access: "초대 공개",
  starts: "2026-12-01T00:00:00+09:00",
  ends: "2027-01-01T00:00:00+09:00",
};
assert.equal(visibility({}), "비공개");
assert.equal(
  visibility(release, Date.parse(release.starts) - 1),
  "비공개 · 초대 공개 예정",
);
assert.equal(visibility(release, Date.parse(release.starts)), "초대 공개");
assert.equal(
  visibility(release, Date.parse(release.ends)),
  "비공개 · 공개 기간 종료",
);
console.log("PASS Korea time visibility at start and end");
