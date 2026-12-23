const prefix = "reframe:draft:";
export function draftKey(uid, kind, id = "new") {
  return prefix + [uid, kind, id].join(":");
}
export function readDraft(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
}
export function writeDraft(key, value) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function clearDrafts(uid, id) {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(prefix + uid + ":") && (!id || key.endsWith(":" + id)))
        sessionStorage.removeItem(key);
    }
  } catch {}
}
