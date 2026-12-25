import { useEffect, useState } from "react";
import { get, keys, getMany } from "idb-keyval";
import { store } from "../lib/store";
import { Link } from "react-router-dom";

export default function LocalRecords({ uid }) {
  const [rows, set] = useState([]),
    [busy, wait] = useState(false),
    [message, say] = useState("");
  useEffect(() => {
    let active = true;
    keys()
      .then(async (list) => {
        const ids = list.filter(
          (k) => typeof k === "string" && !k.startsWith("file-"),
        );
        return (await getMany(ids)).map((r, i) => [ids[i], r]);
      })
      .then((all) => {
        if (active)
          set(
            all
              .filter(
                ([key, r]) =>
                  key === r?.id && ["reviews", "projects"].includes(r.kind),
              )
              .map(([, r]) => r),
          );
      })
      .catch(() => say("브라우저의 체험 기록을 읽을 수 없어요."));
    return () => {
      active = false;
    };
  }, []);
  async function copy(row) {
    wait(true);
    say("");
    try {
      if ((await store.list(row.kind, uid, row.id)).length)
        return say("이미 저장된 기록입니다.");
      const next = structuredClone(row);
      next.access = "비공개";
      next.featured = false;
      const uploaded = new Map();
      async function transfer(obj, key) {
        const path = obj[key];
        if (!path?.startsWith("file-")) return;
        if (!uploaded.has(path)) {
          const file = await get(path);
          if (!file) throw Error();
          uploaded.set(path, await store.file(file, uid));
        }
        obj[key] = uploaded.get(path);
      }
      await transfer(next, "cover");
      await transfer(next, "finalFile");
      for (const note of next.entries || []) {
        await transfer(note, "video");
        for (const file of note.files || []) await transfer(file, "path");
      }
      await store.save(next, uid);
      set((old) => old.filter((r) => r.id !== row.id));
      say("계정에 비공개로 저장했어요. 체험 원본은 유지됩니다.");
    } catch (e) {
      say(
        e.code === "conflict"
          ? "이미 저장된 기록입니다."
          : "복사하지 못했습니다. 로그인과 첨부파일을 확인해 주세요.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <section>
      <Link to="/reviews?view=list">내 감상 기록</Link> ·{" "}
      <Link to="/projects?view=list">내 영상 기록</Link>
      {!!rows.length && (
        <details>
          <summary>이 브라우저의 체험 기록 {rows.length}건</summary>
          {rows.map((r) => (
            <p key={r.id}>
              {r.date} · {r.title}{" "}
              <button disabled={busy} onClick={() => copy(r)}>
                계정에 비공개로 복사
              </button>
            </p>
          ))}
        </details>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
