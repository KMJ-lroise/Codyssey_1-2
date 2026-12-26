import { clearDrafts } from "../lib/drafts";
import { db, publicArtist } from "../lib/store";
import { Account } from "../hooks/useAccount";
import { useContext, useEffect, useRef, useState } from "react";
import { Settings } from "../hooks/useSettings";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { extras, stops } from "../lib/map";
const symbols = {
  자동: "M12 5v7l5 3 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0",
  새벽: "M2 18h20M5 21h14M6 15a6 6 0 0 1 12 0M12 7V1m-3 3 3-3 3 3M2 8l2 2m18-2-2 2",
  낮: "M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  노을: "M2 18h20M5 21h14M6 15a6 6 0 0 1 12 0M12 7V1m-3 3 3 3 3-3M2 8l2 2m18-2-2 2",
  밤: "M20 17A10 10 0 0 1 8 3a10 10 0 1 0 12 14Z",
  효과음: "M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14",
  애니메이션: "M12 2Q12 12 2 12Q12 12 12 22Q12 12 22 12Q12 12 12 2Z",
  기록캘린더:
    "M5 5H19Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 5 5ZM7 2V8M17 2V8M3 10H21M7 14H9M11 14H13M15 14H17M7 17H9M11 17H13",
  계정: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-1a8 6 0 0 1 16 0v1Z",
  메뉴: "M3 6h18M3 12h18M3 18h18",
};
function Icon({ name }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    >
      <path d={symbols[name]} />
    </svg>
  );
}
export default function Controls() {
  const navigate = useNavigate();
  const location = useLocation(),
    onMap = location.pathname === "/";
  const tools = useRef(null);
  const [busy, wait] = useState(false),
    [error, warn] = useState("");
  function closeMenus() {
    tools.current
      ?.querySelectorAll("details[open]")
      .forEach((d) => (d.open = false));
  }
  useEffect(closeMenus, [location.key]);
  useEffect(() => {
    function outside(e) {
      if (!e.target.closest?.(".toolGroup details")) closeMenus();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, []);
  async function logout() {
    if (!user || busy) return;
    wait(true);
    warn("");
    try {
      const { error } = await db.auth.signOut();
      if (error) throw error;
      clearDrafts(user.id);
      closeMenus();
      navigate("/", { replace: true });
    } catch {
      warn("로그아웃하지 못했어요. 다시 시도하세요.");
    } finally {
      wait(false);
    }
  }
  const s = useContext(Settings),
    { user, admin } = useContext(Account);
  return (
    <header>
      <Link to="/" className="logo">
        Frame 하늘섬
      </Link>
      {!onMap && (
        <button
          className="backTrail"
          aria-label="뒤로가기"
          onClick={() =>
            window.history.state?.idx > 0 ? navigate(-1) : navigate("/")
          }
        >
          ← <span>뒤로가기</span>
        </button>
      )}
      <div className="times">
        {Object.keys(symbols)
          .slice(0, 5)
          .map((m) => (
            <button
              key={m}
              title={m}
              aria-label={m}
              aria-pressed={s.mode === m}
              onClick={() => s.choose(m)}
            >
              <Icon name={m} />
            </button>
          ))}
      </div>
      <div className="tools" ref={tools}>
        {[
          ["효과음", s.sound, s.toggleSound],
          ["애니메이션", s.motion, s.toggleMotion],
        ].map(([name, on, fn]) => (
          <button
            key={name}
            aria-label={name}
            title={name + (on ? " 끄기" : " 켜기")}
            aria-pressed={on}
            onClick={fn}
          >
            <Icon name={name} />
          </button>
        ))}
        <div
          className="toolGroup"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              const d = e.target.closest("details");
              closeMenus();
              d?.querySelector("summary")?.focus();
            }
          }}
        >
          <Link
            className="calendarShortcut"
            to="/calendar"
            title="기록 캘린더"
            aria-label="기록 캘린더"
          >
            <Icon name="기록캘린더" />
          </Link>
          <details name="headerMenus">
            <summary aria-label="계정" title="계정">
              <Icon name="계정" />
            </summary>
            <nav aria-label="계정 메뉴">
              {user ? (
                <>
                  <Link to="/profile">마이페이지</Link>
                  <button disabled={busy} onClick={logout}>
                    {busy ? "로그아웃 중…" : "로그아웃"}
                  </button>
                  {admin && <Link to="/admin">관리자</Link>}
                  {error && <small role="alert">{error}</small>}
                </>
              ) : db ? (
                <Link to="/login">로그인</Link>
              ) : (
                <a href="/#/login">로그인</a>
              )}
            </nav>
          </details>
          <details name="headerMenus">
            <summary aria-label="메뉴" title="메뉴">
              <Icon name="메뉴" />
            </summary>
            <nav>
              {[
                ["/", "하늘섬"],
                ...stops.map((x) => [x.path, x.name]),
                ...(publicArtist
                  ? [["/portfolio/" + publicArtist, "공개 작품"]]
                  : []),
                ...Object.entries(extras).filter(([path]) => {
                  if (path === "/profile") return !!user;
                  if (path === "/admin") return admin;
                  if (path === "/login" || path === "/signup") return !user;
                  return true;
                }),
              ].map(([path, name]) => (
                <Link
                  key={path}
                  to={path}
                  onClick={(e) => {
                    e.target.closest("details").open = false;
                    if (
                      !onMap ||
                      !s.motion ||
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey
                    )
                      return;
                    const i = stops.findIndex((stop) => stop.path === path);
                    const target =
                      i >= 0 &&
                      document.querySelectorAll(".world .target")[i * 2];
                    if (target) {
                      e.preventDefault();
                      target.click();
                    }
                  }}
                >
                  {name}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
