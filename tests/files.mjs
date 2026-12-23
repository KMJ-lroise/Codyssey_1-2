import assert from "node:assert/strict";
import { removable } from "../src/lib/attachments.js";
import {
  clearDrafts,
  readDraft,
  writeDraft,
  draftKey,
} from "../src/lib/drafts.js";
const uid = crypto.randomUUID(),
  file = () => uid + "/" + crypto.randomUUID();
const clip = file(),
  image = file(),
  page = file(),
  other = crypto.randomUUID() + "/" + crypto.randomUUID();
const record = {
  cover: image,
  finalFile: clip,
  entries: [
    {
      video: clip,
      files: [{ path: page }, { path: other }, { path: uid + "/../x" }],
    },
  ],
};
assert.deepEqual(
  removable(record, [{ entries: [{ video: clip }] }], uid, true),
  [image, page],
);
assert.deepEqual(removable(record, [], uid, true), [image, clip, page]);
const local = "file-" + crypto.randomUUID();
assert.deepEqual(removable({ cover: local }, [], uid, false), [local]);
assert.deepEqual(removable({ cover: local }, [], uid, true), []);
console.log(
  "PASS keep shared files, reject foreign or invalid paths, remove each attachment once",
);
globalThis.sessionStorage = {
  getItem(k) {
    return this[k] ?? null;
  },
  setItem(k, v) {
    this[k] = v;
  },
  removeItem(k) {
    delete this[k];
  },
};
const a = draftKey(uid, "notes", "1"),
  b = draftKey(uid, "projects", "2"),
  c = draftKey("other", "notes", "1");
for (const k of [a, b, c]) writeDraft(k, { text: k });
clearDrafts(uid, "1");
assert.equal(readDraft(a), null);
assert.equal(readDraft(b).text, b);
clearDrafts(uid);
assert.equal(readDraft(b), null);
assert.equal(readDraft(c).text, c);
console.log("PASS isolate drafts by user and project");
