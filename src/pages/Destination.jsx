import { Link, useLocation } from "react-router-dom";
import { stops } from "../lib/map";
export default function Destination({ name }) {
  const { pathname } = useLocation();
  const stop = stops.find((s) => pathname.startsWith(s.path));
  const list = stop?.path === pathname;
  return (
    <main
      className="destination"
      style={{ "--pos": (stop?.focus ?? 50) + "%" }}
    >
      <article>
        <small>✦　{stop?.place || (name ? "Frame 하늘섬" : "404")}　✦</small>
        <h1>{name || "길을 잃으셨나요?"}</h1>
        <p>
          {!name
            ? "주소를 확인하거나 하늘섬으로 돌아가세요."
            : list
              ? "아직 표시할 작품이 없습니다."
              : "관리자가 발급한 일회용 회원가입 링크로 들어와 주세요."}
        </p>
        {list && pathname != "/portfolio" && (
          <Link to={pathname + "/new"}>
            ＋{" "}
            {pathname === "/reviews"
              ? "감상 기록 작성"
              : "영상 프로젝트 만들기"}
          </Link>
        )}
        {stop && !list && <Link to={stop.path}>전체 목록</Link>}
        <Link to="/">← 하늘섬</Link>
      </article>
    </main>
  );
}
