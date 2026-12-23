import { useRef, useState, useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import { Cover, Notice } from "./Fields";
import Player, { parseVideo } from "./Player";
const captions = {
  reviews: "LIBRARY",
  projects: "CINEMA",
  portfolio: "OBSERVATORY",
};
export function CollectionHeading({ kind, title, count, total, children }) {
  return (
    <div className={"collectionHead " + kind}>
      <div>
        <small>✦　{captions[kind]}</small>
        <h1>{title}</h1>
        <span aria-live="polite">
          {count === total
            ? "전체 " + total + "개"
            : total + "개 중 " + count + "개"}
        </span>
      </div>
      {children}
    </div>
  );
}
export function Tile({ item, onClick, to, remember = false }) {
  const ref = useRef();
  useLayoutEffect(() => {
    if (remember && ref.current && document.activeElement === document.body) {
      ref.current.focus({ preventScroll: true });
      ref.current.scrollIntoView({ block: "center" });
    }
  }, []);
  const Tag = to ? Link : "button";
  return (
    <Tag ref={ref} className="book" {...(to ? { to } : { onClick })}>
      <span className="binding">
        <Cover item={item} />
      </span>
      <strong>{item.title}</strong>
      {item.byline && <small>글 · {item.byline}</small>}
      <small>
        {[item.date, item.show || item.category].filter(Boolean).join(" · ")}
      </small>
      {item.favorite && (
        <span className="favoriteMark" aria-label="즐겨찾기">
          ♥
        </span>
      )}
    </Tag>
  );
}
export function Score({ value }) {
  const n = Number(value);
  const rated = Number.isFinite(n) && n > 0 && n <= 5;
  return (
    <div
      className="stars"
      aria-label={rated ? "5점 만점에 " + n + "점" : "미평가"}
    >
      <span
        className="starFill"
        aria-hidden="true"
        style={{ "--fill": (rated ? n * 20 : 0) + "%" }}
      >
        ★★★★★
      </span>{" "}
      {rated ? n + " / 5" : "미평가"}
    </div>
  );
}
export function Screening({ item }) {
  const api = useRef(),
    [failed, setFailed] = useState(false);
  const final = item.entries
    ?.filter((e) => e.tab === "완성본" && (e.video || parseVideo(e.link)))
    .at(-1);
  const video = item.finalFile || null;
  const source =
    video || parseVideo(item.film) ? { video, link: item.film } : final;
  return (
    <section className="screening">
      <small>나만 보는 미리보기 · 공개 여부는 프로젝트에서 설정해요</small>
      {source ? (
        <>
          <h2>{source.name || "완성 영상"}</h2>
          <Player entry={source} api={api} onError={() => setFailed(true)} />
          {failed && <Notice error="영상 주소와 재생 권한을 확인해 주세요." />}
        </>
      ) : (
        <p>완성본 노트에 영상을 추가하면 여기에서 볼 수 있어요.</p>
      )}
      <Link to={"/projects/" + item.id}>제작 노트 보기</Link>
      <Link to={"/projects/" + item.id + "/edit"}>공개 설정 수정</Link>
    </section>
  );
}
