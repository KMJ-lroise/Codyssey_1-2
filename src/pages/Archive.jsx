import { Shared } from "./Access";
import { useState, useEffect } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { db } from "../lib/store";
import useRecords from "../hooks/useRecords";
import { Notice } from "../components/Fields";
import Calendar from "./Calendar";
import Editor from "./Editor";
import Shelf from "./Shelf";
import { stops } from "../lib/map";
function Login() {
  const [sent, send] = useState(false),
    [code, otp] = useState(""),
    [email, set] = useState(""),
    [msg, say] = useState("");
  return (
    <>
      <h1>로그인</h1>
      {db ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const { error } = sent
              ? await db.auth.verifyOtp({
                  email,
                  token: code.trim(),
                  type: "email",
                })
              : await db.auth.signInWithOtp({
                  email,
                  options: {
                    shouldCreateUser: false,
                    emailRedirectTo: location.origin,
                  },
                });
            if (!error) send(true);
            say(
              error
                ? "등록된 계정과 이메일 주소를 확인하세요."
                : "메일에 도착한 인증번호를 입력하세요.",
            );
          }}
        >
          <label>
            이메일
            <input
              required
              type="email"
              value={email}
              disabled={sent}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          {sent && (
            <label>
              인증번호
              <input
                required
                value={code}
                onChange={(e) => otp(e.target.value)}
              />
            </label>
          )}
          <button>{sent ? "로그인" : "로그인 메일 받기"}</button>
          <p>{msg}</p>
        </form>
      ) : (
        <p>
          현재 이 브라우저에서만 기록을 시험할 수 있어요. 이메일 로그인은 서버
          연결 후 사용할 수 있습니다.
        </p>
      )}
    </>
  );
}
function Records({ uid, path }) {
  const { id } = useParams(),
    kind = path.split("/")[1],
    portfolio = kind === "portfolio";
  const edit = path.endsWith("/edit") || path.endsWith("/new");
  const { rows, loading, error, reload } = useRecords(
    portfolio || kind === "calendar" ? null : kind,
    uid,
    edit ? id : null,
  );
  if (loading) return <Notice text="기록을 불러오는 중…" />;
  if (error) return <Notice error={error} retry={reload} />;
  if (kind === "calendar") return <Calendar rows={rows} />;
  if (edit && id && !rows.length)
    return <Notice text="기록을 찾을 수 없습니다." />;
  if (edit) return <Editor kind={kind} item={id ? rows[0] : null} uid={uid} />;
  return (
    <Shelf
      kind={kind}
      selected={id}
      uid={uid}
      rows={portfolio ? rows.filter((r) => r.featured) : rows}
      portfolio={portfolio}
    />
  );
}
export default function Archive() {
  const { pathname: path } = useLocation();
  const [user, identify] = useState(db ? undefined : { id: "local" });
  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((_, session) =>
      identify(session?.user || null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  const page = path.split("/")[1];
  return (
    <main className="archive">
      <div className="paper">
        <div className="bar links">
          {stops.map((s) => (
            <Link key={s.path} to={s.path}>
              {s.name}
            </Link>
          ))}
          <Link to="/calendar">캘린더</Link>
        </div>
        {!db && <small>체험 모드 · 현재 브라우저에만 저장됩니다</small>}
        {user === undefined ? (
          <Notice text="접속 확인 중…" />
        ) : !user || (page === "login" && !db) ? (
          <Login />
        ) : ["login", "profile"].includes(page) ? (
          <>
            <h1>내 계정</h1>
            <p>{user.email || "체험 사용자"}</p>
            {!db && (
              <a href="/reframe-source.zip" download>
                소스 코드 내려받기
              </a>
            )}
            {db && <Shared />}
            {db && <Link to={"/portfolio/" + user.id}>공개 페이지</Link>}
            {db && <button onClick={() => db.auth.signOut()}>로그아웃</button>}
          </>
        ) : (
          <Records uid={user.id} path={path} />
        )}
      </div>
    </main>
  );
}
