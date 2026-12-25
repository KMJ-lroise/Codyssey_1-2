import { Visibility } from "../components/Sharing";
import {
  CollectionHeading,
  Tile,
  Score,
  Screening,
} from "../components/Collection";
import { clearDrafts } from "../lib/drafts";
import { Team, Discussion } from "./Access";
import { db } from "../lib/store";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useMemo, useState, useLayoutEffect } from "react";
import { Cover, Notice } from "../components/Fields";
import { store } from "../lib/store";
import { metadata } from "../lib/fields";
import Studio from "./Studio";
export default function Shelf({
  kind,
  rows,
  selected,
  uid,
  portfolio = false,
}) {
  const nav = useNavigate(),
    location = useLocation();
  const defaults = {
    q: "",
    category: "전체",
    sort: "최신순",
    fav: false,
    view: "표지",
  };
  const filter = location.state?.filter || defaults;
  const set = (next) =>
    nav(location.pathname + "?view=list", {
      replace: true,
      state: { filter: next },
    });
  const [opened, open] = useState(false),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const list = useMemo(
    () =>
      rows
        .filter(
          (x) =>
            (filter.category === "전체" || x.category === filter.category) &&
            (!filter.fav || x.favorite) &&
            [x.title, x.tags, x.show]
              .join(" ")
              .toLowerCase()
              .includes(filter.q.toLowerCase()),
        )
        .sort((a, b) =>
          filter.sort === "별점순" ? (+b.score || 0) - (+a.score || 0) : 0,
        ),
    [rows, filter],
  );
  const index = list.findIndex((x) => x.id === selected),
    item = list[index];
  const base = "/" + kind;
  const anchor = "reframe:shelf:" + uid + ":" + kind;
  function go(i) {
    const id = list[i].id;
    try {
      sessionStorage.setItem(anchor, id);
    } catch {}
    nav((portfolio ? "/portfolio/preview/" : base + "/") + id, {
      state: { filter },
    });
  }
  let last = location.state?.focus;
  if (!selected && !last)
    try {
      last ||= sessionStorage.getItem(anchor);
    } catch {}

  useLayoutEffect(() => {
    if (selected) window.scrollTo(0, 0);
  }, [selected]);
  const title = portfolio
    ? "포트폴리오"
    : kind === "reviews"
      ? "감상 기록"
      : "내 영상 기록";
  async function remove(withFiles = false) {
    if (
      !confirm(
        withFiles
          ? "이 기록과 연결된 표지, 영상, 첨부파일을 함께 삭제할까요? 되돌릴 수 없어요."
          : "이 기록을 삭제할까요? 첨부파일은 남겨 둡니다.",
      )
    )
      return;
    wait(true);
    try {
      const clean = await store.remove(item.id, uid, withFiles);
      clearDrafts(uid, item.id);
      nav(base + "?view=list", {
        replace: true,
        state: { cleanupFailed: !clean },
      });
    } catch {
      warn("삭제하지 못했습니다. 다시 시도해 주세요.");
      wait(false);
    }
  }
  if (!selected)
    return (
      <>
        {location.state?.cleanupFailed && (
          <Notice error="기록은 삭제했지만 파일 일부가 저장소에 남아 있을 수 있어요." />
        )}
        <CollectionHeading
          kind={kind}
          title={title}
          count={list.length}
          total={rows.length}
        >
          {!portfolio ? (
            <Link className="primary" to={base + "/new"}>
              ＋ 새 기록
            </Link>
          ) : (
            <Link to="/projects">내 영상 기록</Link>
          )}
        </CollectionHeading>
        {portfolio && (
          <p>
            내가 고른 작품을 모아 보는 공간입니다. 여기에 담아도 자동으로
            공개되지 않아요.
          </p>
        )}
        <div className="bar filters">
          <input
            aria-label="작품 검색"
            placeholder="작품 이름 또는 태그 검색"
            value={filter.q}
            onChange={(e) => set({ ...filter, q: e.target.value })}
          />
          <select
            aria-label="분류"
            value={filter.category}
            onChange={(e) => set({ ...filter, category: e.target.value })}
          >
            {["전체", ...new Set(rows.map((x) => x.category))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="정렬"
            value={filter.sort}
            onChange={(e) => set({ ...filter, sort: e.target.value })}
          >
            <option>최신순</option>
            <option>별점순</option>
          </select>
          {!portfolio && (
            <button
              aria-pressed={!!filter.fav}
              onClick={() => set({ ...filter, fav: !filter.fav })}
            >
              {filter.fav ? "♥" : "♡"} 즐겨찾기
            </button>
          )}
          <button
            aria-label="보기 방식 전환"
            onClick={() =>
              set({ ...filter, view: filter.view === "목록" ? "표지" : "목록" })
            }
          >
            {filter.view === "목록" ? "표지 보기" : "목록 보기"}
          </button>
          {(filter.q ||
            filter.fav ||
            filter.category !== "전체" ||
            filter.sort !== "최신순") && (
            <button onClick={() => set({ ...defaults, view: filter.view })}>
              검색 초기화
            </button>
          )}
        </div>
        {!list.length && (
          <Notice
            text={
              rows.length
                ? "조건에 맞는 작품이 없어요."
                : portfolio
                  ? "내 영상 기록에서 작품을 수정하고 ‘내 포트폴리오 미리보기에 추가’를 선택해 주세요."
                  : "아직 작품이 없어요."
            }
          />
        )}
        <div
          className={
            "shelf " + kind + (filter.view === "목록" ? " compact" : "")
          }
        >
          {list.map((x, i) => (
            <Tile
              key={x.id}
              item={x}
              remember={last === x.id}
              onClick={() => go(i)}
            />
          ))}
        </div>
      </>
    );
  if (!item)
    return (
      <>
        <Notice text="작품을 찾을 수 없습니다." />
        <Link to={base + "?view=list"}>전체 목록</Link>
      </>
    );
  return (
    <>
      {location.state?.day && (
        <Link to="/calendar" state={{ day: location.state.day }}>
          ← {location.state.day} 캘린더
        </Link>
      )}
      {location.state?.saved && (
        <Notice
          text={
            db
              ? "계정에 저장했습니다."
              : "이 브라우저에만 저장했습니다. 로그인 후 마이페이지에서 계정에 복사할 수 있어요."
          }
        />
      )}
      <div className="feature">
        <button
          className={"cover " + kind}
          title="상세 기록 열기"
          onClick={() => open(!opened)}
        >
          <Cover item={item} />
        </button>
        <h1>{item.title}</h1>
        {item.byline && <small>글 · {item.byline}</small>}
        <Score value={item.score} />
        {db && !portfolio && <Visibility item={item} uid={uid} />}
        <div className="numbers">
          <button
            aria-label="이전 작품"
            disabled={!index}
            onClick={() => go(index - 1)}
          >
            ‹
          </button>
          {list.map(
            (x, i) =>
              Math.abs(i - index) < 3 && (
                <button
                  key={x.id}
                  aria-pressed={i === index}
                  onClick={() => go(i)}
                >
                  {i + 1}
                </button>
              ),
          )}
          <button
            aria-label="다음 작품"
            disabled={index === list.length - 1}
            onClick={() => go(index + 1)}
          >
            ›
          </button>
        </div>
        <p>
          {index + 1} / {list.length}
        </p>
        <Link to={base + "?view=list"} state={{ filter, focus: item.id }}>
          전체 목록
        </Link>
        <button onClick={() => open(!opened)}>
          {opened ? "접기" : "상세 기록 열기"}
        </button>
      </div>
      {portfolio && <Screening item={item} />}
      {opened && (
        <section>
          <h2>{item.title}</h2>
          {item.byline && <small>글 · {item.byline}</small>}
          <p>
            {item.category} · {item.date} {item.status}
          </p>
          <p>{item.text}</p>
          {[
            ...metadata[item.kind],
            "show",
            "공연명·세부 장르",
            "출연진",
            "회차",
            "좌석",
            "무대 연출",
            "조명 및 음향",
            "tags",
          ].map(
            (k) =>
              item[k] && (
                <p key={k}>
                  <b>
                    {k === "show" ? "공연 종류" : k === "tags" ? "태그" : k}
                  </b>
                  <br />
                  {item[k]}
                </p>
              ),
          )}
          {!portfolio && (
            <>
              <Link to={base + "/" + item.id + "/edit"}>수정</Link>
              <button disabled={busy} onClick={() => remove(false)}>
                삭제
              </button>
              <button disabled={busy} onClick={() => remove(true)}>
                첨부파일까지 삭제
              </button>
            </>
          )}
          {error && <Notice error={error} />}
        </section>
      )}
      {db && !portfolio && (
        <>
          <Team item={item} uid={uid} />
          {kind !== "projects" && (
            <Discussion entries={item.entries} record={item.id} owner />
          )}
        </>
      )}
      {kind === "projects" && !portfolio && (
        <Studio item={item} uid={uid} note={location.state?.note} />
      )}
    </>
  );
}
