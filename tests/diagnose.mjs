import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { diagnose } from "../src/lib/diagnose.js";
for (const test of [
  "ok",
  "denied",
  "file failure",
  "record failure",
  "delete failure",
]) {
  const uid = crypto.randomUUID();
  let row,
    asset,
    writes = 0;
  const client = createClient("https://example.invalid", "test", {
    auth: { persistSession: false },
    global: {
      fetch: async (input, init) => {
        const u = new URL(input),
          p = u.pathname,
          m = init.method;
        const json = (v, status = 200) => Response.json(v, { status });
        if (p.endsWith("/allowed")) return json(test !== "denied");
        if (p.endsWith("/showcase")) return json([]);
        if (p.endsWith("/records")) {
          if (m === "POST") {
            writes++;
            row = JSON.parse(init.body);
            assert.equal(row.owner, uid);
            assert.equal(row.body.access, "비공개");
            return json(null, 201);
          }
          if (!row && m === "GET")
            return json(test === "delete failure" ? [{ id: "remaining" }] : []);
          assert.equal(u.searchParams.get("id"), "eq." + row.id);
          assert.equal(u.searchParams.get("owner"), "eq." + uid);
          if (m === "GET") return json(row);
          if (m === "PATCH") {
            if (test === "record failure")
              return json({ message: "failed" }, 403);
            row.body = JSON.parse(init.body).body;
            return json(null);
          }
          if (m === "DELETE") {
            row = null;
            return json({ id: "deleted" });
          }
        }
        if (p.startsWith("/storage/v1/object/")) {
          if (m === "POST") {
            asset = p.split("/media/")[1];
            assert.ok(asset.startsWith(uid + "/"));
            return json({ Key: asset });
          }
          if (m === "GET")
            return new Response(
              test === "file failure" ? "different" : "RE:FRAME",
            );
          if (m === "DELETE") {
            assert.deepEqual(JSON.parse(init.body).prefixes, [asset]);
            asset = null;
            return json([{}]);
          }
        }
        throw Error("Unexpected request");
      },
    },
  });
  const results = [];
  const errors = await diagnose(
    client,
    uid,
    () => {},
    (s) => results.push(s),
  );
  if (test === "ok") assert.equal(results.length, 7);
  if (test === "delete failure")
    assert.ok(!results.some((s) => s.startsWith("삭제")));
  assert.ok(!JSON.stringify(results).includes(uid));
  assert.equal(errors.length, test === "ok" ? 0 : 1, JSON.stringify(errors));
  assert.equal(writes, test === "denied" ? 0 : 1);
  assert.ok(!row && !asset);
  console.log("PASS storage check", test);
}
