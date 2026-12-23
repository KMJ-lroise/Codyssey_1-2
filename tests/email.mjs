import assert from "node:assert/strict";
import { proof } from "../src/lib/emailProof.js";
const project = "https://example.supabase.co",
  token = "a".repeat(64);
const parse = (s) => proof(s, "test@example.org", project);
const link =
  project +
  "/auth/v1/verify?token=" +
  token +
  "&type=signup&redirect_to=http://localhost:3000";
for (const type of ["signup", "magiclink", "email"])
  assert.deepEqual(parse(link.replace("signup", type)), {
    type,
    token_hash: token,
  });
for (const invalid of [
  link.replace("signup", "recovery"),
  link.replace("example.", "other."),
  "http://localhost:3000/#error",
  link.replace("https:", "http:"),
  "",
])
  assert.equal(parse(invalid), null);
assert.equal(parse("123456").token, "123456");
console.log("PASS email verification links and codes");
