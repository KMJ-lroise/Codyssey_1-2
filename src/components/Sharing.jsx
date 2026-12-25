import { useState, useEffect } from "react";
import { Link, useHref } from "react-router-dom";
import { visibility } from "../lib/visibility";
import { metadata } from "../lib/fields";
import { Field } from "./Fields";
export const exposed = {
  title: "작품 이름",
  category: "종류",
  date: "날짜",
  score: "별점",
  text: "본문",
  tags: "태그",
  film: "완성 영상 주소",
  cover: "표지 이미지",
  finalFile: "업로드한 완성본",
};
export function Sharing({ draft, put }) {
  return (
    <details>
      <summary>공개 범위와 기간</summary>
      <Field
        label="게시물 공개 범위"
        value={draft.access || "비공개"}
        options={["비공개", "초대 공개", "전체 공개"]}
        onChange={(v) => put("access", v)}
      />
      <p>
        비공개여도 직접 지정한 공동 작업자는 아래에서 허용한 항목을 볼 수
        있습니다. 기간을 비우면 무제한입니다.
      </p>
      <div className="columns">
        {["starts", "ends"].map((k, i) => (
          <Field
            key={k}
            type="datetime-local"
            label={(i ? "종료" : "시작") + " · 한국 시간"}
            value={draft[k]?.slice(0, 16)}
            onChange={(v) => put(k, v ? v + ":00+09:00" : "")}
          />
        ))}
      </div>
      {draft.kind === "projects" && (
        <Field
          label="공유할 완성 영상 주소"
          type="url"
          value={draft.film}
          onChange={(v) => put("film", v)}
        />
      )}
      {draft.kind === "projects" && (
        <label>
          공유할 완성본 선택
          <select
            value={draft.finalFile || ""}
            onChange={(e) => put("finalFile", e.target.value)}
          >
            <option value="">공유하지 않음</option>
            {draft.entries
              .filter((e) => e.video)
              .map((e) => (
                <option key={e.id} value={e.video}>
                  {e.name}
                </option>
              ))}
          </select>
          표지와 완성본은 아래 항목의 공개 범위도 정해야 보여요.
        </label>
      )}
      <div className="columns">
        {[
          ...Object.keys(exposed).filter(
            (k) =>
              draft.kind === "projects" || !["film", "finalFile"].includes(k),
          ),
          ...metadata[draft.kind],
        ].map((k) => (
          <Field
            key={k}
            label={exposed[k] || k}
            value={draft.fields?.[k] || "비공개"}
            options={["비공개", "공동 작업", "초대", "공개"]}
            onChange={(v) => put("fields", { ...draft.fields, [k]: v })}
          />
        ))}
      </div>
    </details>
  );
}

export function Visibility({ item, uid }) {
  const [now, setNow] = useState(Date.now);
  const [message, say] = useState("");
  const path = useHref("/portfolio/" + uid + "/" + item.id);
  useEffect(() => {
    function update() {
      setNow(Date.now());
    }
    const timer = setInterval(update, 1000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, []);
  const status = visibility(item, now);
  const date = (v) =>
    new Date(v).toLocaleString("ko-KR", {
      timeZone: "Asia/Seoul",
      dateStyle: "medium",
      timeStyle: "short",
    });
  return (
    <section className="visibility">
      <strong>{status}</strong>
      {item.access &&
        item.access !== "비공개" &&
        (item.starts || item.ends) && (
          <p>
            {item.starts ? date(item.starts) : "즉시"} ~{" "}
            {item.ends ? date(item.ends) : "무제한"} (한국 시간)
          </p>
        )}
      {status === "초대 공개" && (
        <p>초대받은 방문자와 열람 권한이 있는 회원에게만 공개됩니다.</p>
      )}
      {status === "전체 공개" && (
        <>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  new URL(path, window.location.href).href,
                );
                say("공개 주소를 복사했어요.");
              } catch {
                say("작품을 열어 주소창의 링크를 복사해 주세요.");
              }
            }}
          >
            공개 주소 복사
          </button>{" "}
          <Link to={"/portfolio/" + uid + "/" + item.id}>공개 작품 열기</Link>
          <p role="status">{message}</p>
        </>
      )}
    </section>
  );
}
