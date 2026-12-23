import { draftKey, readDraft, writeDraft } from "../lib/drafts";
import { Sharing } from "../components/Sharing";
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { store, today, id } from "../lib/store";
import { categories, shows, metadata } from "../lib/fields";
import { Notice, Field, Cover } from "../components/Fields";
export default function Editor({ item, kind, uid }) {
  const project = kind === "projects",
    nav = useNavigate();
  const storageKey = draftKey(uid, kind, item?.id);
  const [saved] = useState(() => readDraft(storageKey));
  const mismatch = !!saved && saved.revision !== (item?.revision || null);
  const [restored, restore] = useState(!!saved && !mismatch);
  const [dirty, mark] = useState(!!saved && !mismatch);
  const [failed, fail] = useState(false);
  const [draft, change] = useState(() =>
    restored
      ? { ...saved.data, entries: item?.entries || [] }
      : item || {
          id: id(),
          date: today(),
          kind,
          category: project ? "단편영화" : "영화",
          status: "제작 중",
          score: "미평가",
          entries: [],
          fields: Object.fromEntries(
            [
              "title",
              "category",
              "date",
              "담당 역할",
              "사용 프로그램",
              "사용 장비",
              "영상 길이",
              "제작 완료일",
              "film",
              ...(project ? ["text"] : []),
            ].map((k) => [k, "공개"]),
          ),
        },
  );
  const [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [link, setLink] = useState("");
  function put(k, v) {
    const next = { ...draft, [k]: v };
    change(next);
    mark(true);
    const { entries, ...data } = next;
    fail(!writeDraft(storageKey, { data, revision: item?.revision || null }));
  }
  function field(k, label = k, type = "text", options) {
    return (
      <Field
        key={k}
        label={label}
        value={draft[k]}
        onChange={(v) => put(k, v)}
        type={type}
        options={options}
      />
    );
  }
  async function attach(file) {
    wait(true);
    warn("");
    try {
      if (!file) {
        const u = new URL(link);
        if (u.protocol !== "https:") throw Error();
        const res = await fetch(u, {
          credentials: "omit",
          referrerPolicy: "no-referrer",
        });
        file = await res.blob();
      }
      if (
        !/^image\/(png|jpeg|webp|avif)$/.test(file.type) ||
        file.size > 10 * 1024 * 1024
      )
        throw Error();
      put("cover", await store.file(file, uid));
    } catch {
      warn(
        "이미지를 가져오지 못했습니다. 외부 사이트에서 허용하지 않으면 10MB 이하 사진을 직접 올려 주세요.",
      );
    } finally {
      wait(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (draft.starts && draft.ends && draft.starts >= draft.ends)
      return warn("종료일은 시작일보다 늦어야 합니다.");
    if (!draft.title?.trim() || !draft.text?.trim() || !draft.date)
      return warn("제목, 날짜와 내용을 모두 입력해 주세요.");
    wait(true);
    try {
      await store.save(draft, uid, item);
      writeDraft(storageKey, null);
      nav("/" + kind + "/" + draft.id, {
        replace: true,
        state: { saved: true },
      });
    } catch (error) {
      warn(
        error.code === "conflict"
          ? "다른 곳에서 수정되었거나 삭제됐어요. 작성한 내용을 확인하고 새로고침하세요."
          : "저장에 실패했습니다. 저장 공간과 권한을 확인해 주세요.",
      );
      wait(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <h1>
        {project ? "영상 프로젝트" : "감상 기록"} {item ? "수정" : "작성"}
      </h1>
      {mismatch && !dirty && (
        <Notice text="저장된 원본이 바뀌어 이전 초안을 자동으로 적용하지 않았어요." />
      )}
      {mismatch && !dirty && (
        <details>
          <summary>이전 초안 확인</summary>
          <p>{saved.data.title}</p>
          <p>{saved.data.text}</p>
          <button
            type="button"
            onClick={() => {
              put("text", saved.data.text);
              restore(true);
            }}
          >
            본문만 가져오기
          </button>
        </details>
      )}
      {dirty && (
        <div className="draftBanner" role="status">
          {failed
            ? "임시 저장 공간이 부족해요. 화면을 떠나기 전에 저장하세요."
            : (restored ? "임시 글을 불러왔어요. " : "") +
              "이 탭에 임시 저장됨 · 작품 목록에 반영하려면 저장을 누르세요."}
        </div>
      )}
      <fieldset disabled={busy}>
        <div className="columns">
          {field("title", "작품 이름 *")}
          {field("date", project ? "제작 시작일 *" : "감상 날짜 *", "date")}
          {field(
            "category",
            "카테고리",
            "text",
            project ? undefined : categories,
          )}
          {draft.category === "공연" && (
            <>
              {field("show", "공연 종류", "text", shows)}
              {[
                "공연명·세부 장르",
                "출연진",
                "회차",
                "좌석",
                "무대 연출",
                "조명 및 음향",
              ].map((k) => field(k))}
            </>
          )}
          {project && field("status", "제작 상태", "text", ["제작 중", "완성"])}
          {field("score", "별점", "text", [
            "미평가",
            "0.5",
            "1",
            "1.5",
            "2",
            "2.5",
            "3",
            "3.5",
            "4",
            "4.5",
            "5",
          ])}
        </div>
        {field("text", project ? "프로젝트 소개 *" : "감상평 *", "memo")}
        <details open={!!item}>
          <summary>세부 기록 및 태그</summary>
          <div className="columns">
            {metadata[kind].map((k, i) =>
              field(
                k,
                k,
                project && i === 0 ? "date" : i > 2 ? "memo" : "text",
              ),
            )}
            {field("tags", "태그")}
          </div>
        </details>
        <label>
          대표 이미지
          <input
            type="file"
            accept="image/*"
            onChange={(e) => e.target.files[0] && attach(e.target.files[0])}
          />
        </label>
        <Field label="외부 이미지 주소" value={link} onChange={setLink} />
        <button type="button" disabled={!link} onClick={() => attach()}>
          이미지 가져오기
        </button>
        {draft.cover && (
          <div className="thumb">
            <Cover item={draft} />
            <button type="button" onClick={() => put("cover", "")}>
              사진 지우기
            </button>
          </div>
        )}
        <label>
          <input
            type="checkbox"
            checked={!!draft.favorite}
            onChange={(e) => put("favorite", e.target.checked)}
          />{" "}
          즐겨찾기
        </label>
        {project && (
          <label>
            <input
              type="checkbox"
              checked={!!draft.featured}
              onChange={(e) => put("featured", e.target.checked)}
            />{" "}
            내 포트폴리오 미리보기에 추가 (비공개)
          </label>
        )}
        <Sharing draft={draft} put={put} />
      </fieldset>
      {error && <Notice error={error} />}
      <div className="bar">
        <Link to={"/" + kind}>{dirty ? "나중에 이어 쓰기" : "취소"}</Link>
        {dirty && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (confirm("작성 중인 초안만 버릴까요?")) {
                writeDraft(storageKey, null);
                nav("/" + kind);
              }
            }}
          >
            초안 버리기
          </button>
        )}
        <button className="primary" disabled={busy}>
          {busy ? "처리 중…" : "저장"}
        </button>
      </div>
    </form>
  );
}
