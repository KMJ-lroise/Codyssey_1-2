import { get, set, del, values } from "idb-keyval";
import { createClient } from "@supabase/supabase-js";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = import.meta.env;
export const db =
  url && key && !new URLSearchParams(location.search).has("demo")
    ? createClient(url, key)
    : null;
export const today = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const id = () => crypto.randomUUID();
async function check(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}
export const store = {
  async list(kind, uid, item) {
    if (!db)
      return item
        ? [await get(item)].filter(Boolean)
        : (await values()).filter((x) => x?.kind);
    let q = db.from("records").select("id,body").eq("owner", uid);
    if (item) q = q.eq("id", item);
    if (kind) q = q.eq("kind", kind);
    return (await check(q)).map((x) => ({ ...x.body, id: x.id }));
  },
  async save(record, owner) {
    if (!db) return set(record.id, record);
    await check(
      db
        .from("records")
        .upsert({ id: record.id, kind: record.kind, owner, body: record })
        .select("id")
        .single(),
    );
  },
  async remove(item) {
    if (!db) return del(item);
    await check(db.from("records").delete().eq("id", item).select().single());
  },
  async file(file, uid) {
    if (!db) {
      const k = "file-" + id();
      await set(k, file);
      return k;
    }
    const path = uid + "/" + id();
    await check(db.storage.from("media").upload(path, file));
    return path;
  },
  async resolve(path) {
    if (!path) return "";
    if (path.startsWith("file-") && !db)
      return URL.createObjectURL(await get(path));
    if (db && path.includes("/"))
      return (await check(db.storage.from("media").createSignedUrl(path, 300)))
        .signedUrl;
    return "";
  },
};

import { proof } from "./emailProof";
export async function confirmMail(email, value) {
  const params = proof(value, email, url);
  if (!params) return { error: { code: "invalid_proof" } };
  if (!params.token_hash) return db.auth.verifyOtp(params);
  // Verify without following a supplied URL or persisting a different user's session.
  const temp = createClient(url, key, {
    auth: {
      persistSession: false,
      detectSessionInUrl: false,
      autoRefreshToken: false,
      storageKey: "reframe-verify",
    },
  });
  const { data, error } = await temp.auth.verifyOtp(params);
  if (error) return { error };
  if (
    !data.session ||
    data.user?.email?.toLowerCase() !== email.trim().toLowerCase()
  )
    return { error: { code: "different_email" } };
  const { access_token, refresh_token } = data.session;
  return db.auth.setSession({ access_token, refresh_token });
}
