import { draftKey, readDraft, writeDraft } from "../lib/drafts";
import { Discussion } from "./Access";
import { db } from "../lib/store";
import { useState, useRef } from "react";
import { post, stages, tasks } from "../lib/fields";
import { store, id, today } from "../lib/store";
import { Field, Notice, FileLink } from "../components/Fields";
import Player, { TimeText, formatTime, parseVideo } from "../components/Player";
export default function Studio({ item, uid, note }) {
  const start = item.entries?.find((entry) => entry.id === note);
  const [entries, setEntries] = useState(item.entries || []),
    [tab, choose] = useState(start?.tab || "편집"),
    [key, select] = useState(start?.id || null);
  const storageKey = draftKey(uid, "notes", item.id);
  const [pending, preserve] = useState(() => readDraft(storageKey) || {});
  const [failed, fail] = useState(false);
  const [base, setBase] = useState(item);
  const [draft, setDraft] = useState(null),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const [all, toggle] = useState(false),
    [comment, type] = useState(""),
    [request, seek] = useState(null);
  const api = useRef(),
    input = useRef();
  const group = entries.filter((e) => e.tab === tab),
    current = group.find((e) => e.id === key) || group.at(-1);
  const comments = (all ? entries : [current]).flatMap((e) =>
    (e?.comments || []).map((c) => ({ ...c, version: e })),
  );
  const totals = ["수정 사항 반영", "제안 참고", "검토 중"];
  function keep(next) {
    preserve(next);
    fail(!writeDraft(storageKey, Object.keys(next).length ? next : null));
  }
  function edit(value) {
    setDraft(value);
    if (value)
      keep({
        ...pending,
        [value.id]: {
          value,
          original:
            pending[value.id]?.original ??
            JSON.stringify(entries.find((x) => x.id === value.id) || null),
        },
      });
  }
  function discard(id) {
    const next = { ...pending };
    delete next[id];
    keep(next);
    if (draft?.id === id) setDraft(null);
  }
  function resume({ value }) {
    choose(value.tab);
    select(value.id);
    setDraft(value);
    warn("");
  }
  function move(t, k = null, n = null) {
    choose(t);
    select(k);
    seek(n === null ? null : { seconds: n });
    edit(null);
    type("");
    warn("");
  }
  function create() {
    const unfinished = Object.values(pending).find(
      (d) => d.value.tab === tab && d.original === "null",
    );
    if (unfinished) return resume(unfinished);
    const lastNumber = group.reduce(
      (max, e) =>
        Math.max(max, Number(e.name?.match(/^(\d+)차 편집/)?.[1] || 0)),
      group.length,
    );
    const todo = (current?.todo || []).filter((x) => !x.done);
    edit({
      id: id(),
      tab,
      date: today(),
      name:
        tab === "편집"
          ? lastNumber + 1 + "차 편집"
          : tab + " " + (group.length + 1),
      todo: tab === "편집" ? todo : [],
      files: [],
      comments: [],
      task: post[0],
    });
  }
  async function commit(next, k = current?.id) {
    wait(true);
    warn("");
    try {
      const result = await store.save(
        {
          ...base,
          entries: next,
          finalFile: next.some((e) => e.video === base.finalFile)
            ? base.finalFile
            : "",
        },
        uid,
        base,
      );
      setBase(result);
      if (draft) discard(draft.id);
      else if (k === null && current) discard(current.id);
      setEntries(next);
      select(k);
      edit(null);
      type("");
    } catch (err) {
      warn(
        err.code === "conflict"
          ? "다른 곳에서 바뀐 기록입니다. 새로고침한 뒤 초안을 확인하세요."
          : "저장하지 못했습니다. 다시 시도해 주세요.",
      );
    } finally {
      wait(false);
    }
  }
  function patch(e) {
    commit(entries.map((x) => (x.id === e.id ? e : x)));
  }
  function field(k, label = k, t = "memo", options) {
    return (
      <Field
        key={k}
        label={label}
        type={t}
        options={options}
        value={draft[k]}
        onChange={(v) => edit({ ...draft, [k]: v })}
      />
    );
  }
  async function upload(files, video) {
    wait(true);
    try {
      const saved = [];
      for (const f of files)
        saved.push({ path: await store.file(f, uid), name: f.name });
      edit(
        video
          ? { ...draft, video: saved[0].path, link: "" }
          : { ...draft, files: [...draft.files, ...saved] },
      );
    } catch {
      warn("파일을 저장할 수 없습니다. 용량과 권한을 확인해 주세요.");
    } finally {
      wait(false);
    }
  }
  async function insert() {
    try {
      const n = await api.current?.time();
      if (!Number.isFinite(n)) throw Error();
      const pos = input.current.selectionStart,
        txt = formatTime(n) + " ";
      type(comment.slice(0, pos) + txt + comment.slice(pos));
      requestAnimationFrame(() => {
        input.current.focus();
        input.current.setSelectionRange(pos + txt.length, pos + txt.length);
      });
    } catch {
      warn("영상을 불러온 뒤 다시 눌러 주세요.");
    }
  }
  function update(c, values) {
    const e = c.version;
    patch({
      ...e,
      comments: e.comments.map((x) =>
        x.id === c.id ? { ...x, ...values } : x,
      ),
    });
  }
  return (
    <section>
      {db && <Discussion record={item.id} entries={entries} owner />}
      <h2>제작 노트</h2>
      {failed && (
        <Notice error="임시 저장 공간이 부족해요. 이동 전에 노트를 저장하세요." />
      )}
      {Object.values(pending)
        .filter((d) => d.value.id !== draft?.id)
        .map((d) => {
          const stale =
            d.original !==
            JSON.stringify(entries.find((x) => x.id === d.value.id) || null);
          return (
            <div className="draftBanner" key={d.value.id}>
              <strong>{d.value.name || d.value.tab} · 초안</strong>
              {stale ? (
                <details>
                  <summary>원본 변경됨 · 이전 내용 보기</summary>
                  <p>{d.value.body}</p>
                  <p>{d.value.more}</p>
                </details>
              ) : (
                <button disabled={busy} onClick={() => resume(d)}>
                  이어서 작성
                </button>
              )}
              <button
                disabled={busy}
                onClick={() =>
                  confirm("이 초안을 지울까요?") && discard(d.value.id)
                }
              >
                초안 버리기
              </button>
            </div>
          );
        })}

      <div className="bar">
        {stages.map((t) => (
          <button
            key={t}
            disabled={busy}
            aria-pressed={tab === t}
            onClick={() => {
              move(t);
              toggle(false);
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="bar">
        {group.map((e) => (
          <button
            disabled={busy}
            key={e.id}
            aria-pressed={current?.id === e.id}
            onClick={() => move(tab, e.id)}
          >
            {e.name}
          </button>
        ))}
        <button disabled={busy} onClick={create}>
          ＋ {tab} 추가
        </button>
      </div>
      {error && <Notice error={error} />}
      {draft ? (
        <fieldset disabled={busy}>
          {field("name", "기록 이름", "text")}
          {field("date", "작업 날짜", "date")}
          {tab === "후반 작업" && field("task", "작업 종류", "text", post)}
          {field(
            "body",
            tab === "편집" ? "이번 편집에서 작업한 내용" : "작업 내용",
          )}
          {(tasks[tab] || tasks[draft.task] || []).map((k) => field(k))}
          {tab === "편집" && (
            <>
              <h3>다음 편집 수정 사항</h3>
              {draft.todo.map((x, i) => (
                <label key={i}>
                  <input
                    type="checkbox"
                    checked={x.done}
                    onChange={() =>
                      edit({
                        ...draft,
                        todo: draft.todo.map((v, j) =>
                          i === j ? { ...v, done: !v.done } : v,
                        ),
                      })
                    }
                  />
                  {x.text}
                </label>
              ))}
              {field("more", "새 수정 사항을 한 줄씩 입력하세요")}
            </>
          )}
          {field("link", "YouTube · Vimeo · 영상 파일 주소", "url")}
          <label>
            <input
              type="checkbox"
              checked={!!draft.teamVideo}
              onChange={(e) => edit({ ...draft, teamVideo: e.target.checked })}
            />
            지정한 공동 작업자에게 이 버전 이름과 영상 공유
          </label>
          <label>
            영상 직접 올리기
            <input
              type="file"
              accept="video/*"
              onChange={(e) =>
                e.target.files.length && upload(e.target.files, true)
              }
            />
          </label>
          {draft.video && (
            <button onClick={() => edit({ ...draft, video: null })}>
              첨부 영상 해제
            </button>
          )}
          <label>
            문서·사진·소리 첨부
            <input
              type="file"
              multiple
              onChange={(e) => upload(e.target.files, false)}
            />
          </label>
          {draft.files.map((f) => (
            <button
              key={f.path}
              onClick={() =>
                edit({ ...draft, files: draft.files.filter((x) => x !== f) })
              }
            >
              {f.name} ×
            </button>
          ))}
          <div className="bar">
            <button onClick={() => edit(null)}>나중에 이어 쓰기</button>
            <button
              onClick={() =>
                confirm("이 초안을 지울까요?") && discard(draft.id)
              }
            >
              초안 버리기
            </button>
            <button
              className="primary"
              onClick={() => {
                if (!draft.name.trim() || !draft.date)
                  return warn("기록 이름과 날짜를 확인하세요.");
                if (draft.link && !parseVideo(draft.link))
                  return warn("https로 시작하는 영상 주소를 확인하세요.");
                const e = {
                  ...draft,
                  more: "",
                  todo: [
                    ...draft.todo,
                    ...(draft.more || "")
                      .split("\n")
                      .filter((s) => s.trim())
                      .map((text) => ({ text, done: false })),
                  ],
                };
                commit(
                  entries.some((x) => x.id === e.id)
                    ? entries.map((x) => (x.id === e.id ? e : x))
                    : [...entries, e],
                  e.id,
                );
              }}
            >
              {busy ? "저장 중…" : "노트 저장"}
            </button>
          </div>
        </fieldset>
      ) : current ? (
        <>
          <h3>
            {current.name} · {current.date}
          </h3>
          <Player
            key={current.id + current.link + current.video}
            entry={current}
            api={api}
            request={request}
            onError={() =>
              warn("재생할 수 없는 위치이거나 영상 접근이 제한되어 있습니다.")
            }
          />
          <p>{current.body}</p>
          {[
            ...(tasks[tab] || []),
            ...(tab === "후반 작업"
              ? ["task", ...(tasks[current.task] || [])]
              : []),
          ].map(
            (k) =>
              current[k] && (
                <p key={k}>
                  {k === "task" ? "종류" : k} · {current[k]}
                </p>
              ),
          )}
          {current.todo.map((v, i) => (
            <p key={i}>
              {v.done ? "☑" : "☐"} {v.text}
            </p>
          ))}
          {current.files.map((f) => (
            <FileLink file={f} key={f.path} />
          ))}
          <button
            disabled={busy || !!pending[current.id]}
            onClick={() => edit(current)}
          >
            노트 수정
          </button>
          <button
            onClick={() =>
              confirm("댓글을 포함해 이 노트를 삭제할까요?") &&
              commit(
                entries.filter((x) => x.id !== current.id),
                null,
              )
            }
          >
            노트 삭제
          </button>
        </>
      ) : (
        <Notice text="첫 작업 노트를 추가해 보세요." />
      )}
      {!draft && (
        <fieldset disabled={busy}>
          <h3>
            {db ? "개인 메모" : "피드백"} · {comments.length}
          </h3>
          <button aria-pressed={!all} onClick={() => toggle(false)}>
            버전별 댓글
          </button>
          <button aria-pressed={all} onClick={() => toggle(true)}>
            프로젝트 전체 댓글
          </button>
          {totals.map((s) => {
            const n = comments.filter((c) => c.state === s).length;
            return (
              <label key={s}>
                {s} {n}건 <progress max={comments.length || 1} value={n} />
              </label>
            );
          })}
          {comments.map((c) => (
            <section key={c.id}>
              <small>
                {c.version.tab} · {c.version.name} · {c.date}
              </small>
              <p>
                <TimeText
                  text={c.text}
                  seek={(n) => move(c.version.tab, c.version.id, n)}
                />
              </p>
              <label>
                <input
                  type="checkbox"
                  checked={!!c.read}
                  onChange={() => update(c, { read: !c.read })}
                />
                읽음
              </label>
              {totals.slice(0, 2).map((s) => (
                <label key={s}>
                  <input
                    type="checkbox"
                    checked={c.state === s}
                    onChange={() =>
                      update(c, {
                        state: c.state === s ? "검토 중" : s,
                        read: true,
                      })
                    }
                  />
                  {s}
                </label>
              ))}
            </section>
          ))}
          {current && (
            <>
              <label>
                {current.name}에 댓글 작성
                <textarea
                  ref={input}
                  value={comment}
                  onChange={(e) => type(e.target.value)}
                />
              </label>
              {(current.link || current.video) && (
                <button onClick={insert}>현재 재생 시간 추가</button>
              )}
              <button
                disabled={!comment.trim()}
                onClick={() =>
                  patch({
                    ...current,
                    comments: [
                      ...current.comments,
                      {
                        text: comment,
                        id: id(),
                        state: "검토 중",
                        date: today(),
                      },
                    ],
                  })
                }
              >
                댓글 등록
              </button>
            </>
          )}
        </fieldset>
      )}
    </section>
  );
}
