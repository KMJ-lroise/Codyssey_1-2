import { removable } from "./attachments";
import { get, set, del, delMany, update, keys, getMany } from "idb-keyval";
import { createClient } from "@supabase/supabase-js";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = import.meta.env;
export const db =
  url && key && !new URLSearchParams(location.search).has("demo")
    ? createClient(url, key)
    : null;
export const publicArtist = db && import.meta.env.VITE_PUBLIC_ARTIST;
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
        : (
            await getMany(
              (await keys()).filter(
                (k) => typeof k === "string" && !k.startsWith("file-"),
              ),
            )
          ).filter((x) => x?.kind);
    let q = db.from("records").select("id,body").eq("owner", uid);
    if (item) q = q.eq("id", item);
    if (kind) q = q.eq("kind", kind);
    return (await check(q)).map((x) => ({ ...x.body, id: x.id }));
  },
  async save(record, owner, original) {
    const next = { ...record, revision: id() };
    const conflict = () =>
      Object.assign(Error("record changed"), { code: "conflict" });
    if (!db) {
      await update(record.id, (latest) => {
        if (!!latest !== !!original || latest?.revision !== original?.revision)
          throw conflict();
        return next;
      });
      return next;
    }
    let query = db.from("records");
    if (original) {
      query = query
        .update({ body: next })
        .eq("owner", owner)
        .eq("id", record.id);
      query = original.revision
        ? query.eq("body->>revision", original.revision)
        : query.is("body->>revision", null);
    } else
      query = query.insert({
        id: record.id,
        kind: record.kind,
        owner,
        body: next,
      });
    const result = await query.select("id").maybeSingle();
    if (result.error && result.error.code !== "23505") throw result.error;
    if (!result.data) throw conflict();
    return next;
  },
  async remove(item, uid, withFiles = false) {
    let deleted;
    if (!db) {
      deleted = await get(item);
      await del(item);
    } else {
      deleted = (
        await check(
          db
            .from("records")
            .delete()
            .eq("id", item)
            .eq("owner", uid)
            .select("body")
            .single(),
        )
      ).body;
    }
    if (!withFiles || !deleted) return true;
    try {
      let remaining;
      if (db) {
        const { data, count, error } = await db
          .from("records")
          .select("body", { count: "exact" })
          .eq("owner", uid);
        if (error || data.length !== count) return false;
        remaining = data.map((row) => row.body);
      } else remaining = await this.list(null, uid);
      const paths = removable(deleted, remaining, uid, !!db);
      if (!paths.length) return true;
      if (!db) await delMany(paths);
      else {
        const removed = await check(db.storage.from("media").remove(paths));
        if (removed.length !== paths.length) return false;
      }
      return true;
    } catch {
      return false;
    }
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
