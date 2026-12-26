import LocalRecords from "../components/LocalRecords";
import { Account } from "../hooks/useAccount";
import { useContext } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Register from "../components/Register";
import Interior from "../components/Interior";
import { clearDrafts } from "../lib/drafts";
import PasswordOption from "../components/PasswordOption";
import { useMailLimit } from "../hooks/useMailLimit";
import EmailProof from "../components/EmailProof";
import { confirmMail } from "../lib/store";
import AccountCheck from "../components/AccountCheck";
import { Shared } from "./Access";
import { useState, useEffect } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { db, publicArtist } from "../lib/store";
import useRecords from "../hooks/useRecords";
import { Notice } from "../components/Fields";
import Calendar from "./Calendar";
import Editor from "./Editor";
import Shelf from "./Shelf";
import { stops } from "../lib/map";
function Login({ joining, join }) {
  const navigate = useNavigate();
  const [ticket, link] = useState(""),
    [recover, reset] = useState(false);
  const [sent, send] = useState(false),
    [code, otp] = useState(""),
    [email, set] = useState(""),
    [msg, say] = useState("");
  const [busy, wait] = useState(false);
  const { seconds, pause, advice } = useMailLimit();
  async function submit(check) {
    if (busy || (!check && seconds)) return;
    wait(true);
    say("");
    try {
      const address = email.trim().toLowerCase();
      const { error } = check
        ? await confirmMail(address, code)
        : await db.auth.signInWithOtp({
            email: address,
            options: {
              shouldCreateUser: false,
              emailRedirectTo: location.origin + "/",
            },
          });
      if (error) {
        if (error.status === 429) {
          if (check)
            say("인증 시도가 많아요. 잠시 후 최신 링크로 다시 확인해 주세요.");
          else {
            pause(error);
            say(
              error.code === "over_email_send_rate_limit"
                ? ""
                : "새 메일 요청이 제한됐어요. 잠시 기다려 주세요.",
            );
          }
        } else if (
          !check &&
          (error.code === "otp_disabled" || error.status === 500)
        )
          say(
            "가입 당시 인증한 이메일을 확인하세요. 신규 가입은 초대 링크에서 진행해 주세요.",
          );
        else if (error.code === "invalid_proof")
          say("이 사이트의 인증 메일에서 링크 주소 전체를 복사해 주세요.");
        else if (error.code === "different_email")
          say(
            "처음 입력한 이메일과 다른 계정입니다. 주소를 확인한 뒤 다시 요청하세요.",
          );
        else if (check)
          say(
            "링크나 번호가 유효하지 않아요. 이미 열었거나 만료됐다면 새 메일을 요청하세요.",
          );
        else if (error.code === "email_address_not_authorized")
          say(
            "메일 서비스에서 이 주소로 발송할 수 없어요. 관리자에게 메일 발송 설정을 요청해 주세요.",
          );
        else
          say(
            "메일을 보내지 못했어요. 회원은 가입한 주소를, 첫 방문자는 초대장을 확인하세요.",
          );
        return;
      }
      if (!check) {
        send(true);
        pause();
        otp("");
        say(
          "메일이 도착하면 아래 안내를 따라 주세요. 메일이 보이지 않으면 스팸함도 확인해 주세요.",
        );
      }
    } catch {
      say("인터넷 연결을 확인한 뒤 다시 시도하세요.");
    } finally {
      wait(false);
    }
  }
  async function signup(alreadySent) {
    if (busy || (!alreadySent && seconds)) return;
    const token = ticket
      .trim()
      .match(
        /(?:signup|invite)\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})\/?$/i,
      )?.[1];
    if (!token)
      return say("관리자가 보낸 회원가입용 초대 링크를 확인해 주세요.");
    const address = email.trim().toLowerCase();
    wait(true);
    say("");
    try {
      const { data, error } = await db.rpc("invite_info", { code: token });
      if (error) throw error;
      if (data?.[0]?.mode !== "member")
        return say(
          "사용 가능한 회원가입용 초대가 아닙니다. 열람용 링크로는 가입할 수 없어요.",
        );
      if (!alreadySent) {
        const response = await db.auth.signInWithOtp({
          email: address,
          options: {
            data: { invite: token },
            emailRedirectTo: location.origin + "/",
          },
        });
        if (response.error) throw response.error;
        pause();
      }
      navigate("/signup/" + token, { state: { verificationEmail: address } });
    } catch (error) {
      if (error.status === 429) pause(error);
      say(
        error.status === 429
          ? "메일 발송이 제한됐어요. 잠시 후 다시 시도하세요."
          : "초대 대상 이메일과 인터넷 연결을 확인해 주세요.",
      );
    } finally {
      wait(false);
    }
  }
  if (db && !joining && !recover)
    return (
      <>
        <div className="loginHeading">
          <h1>로그인</h1>
          <a href="?demo=1#/reviews">로그인없이 구경만 하기</a>
        </div>
        <PasswordOption join={() => join(true)} />
        <button onClick={() => reset(true)}>
          이메일 인증으로 로그인 · 비밀번호 찾기
        </button>
      </>
    );
  return (
    <>
      <button
        onClick={() => {
          say("");
          send(false);
          otp("");
          join(false);
          reset(false);
        }}
      >
        ← 로그인으로
      </button>
      <h1>{joining ? "회원가입" : "기존 회원 이메일 로그인"}</h1>
      {joining && db && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            signup(false);
          }}
        >
          <p>
            관리자가 보낸 회원가입용 초대가 필요해요. 가입에 사용할 이메일
            주소를 입력하고 초대 링크를 붙여 넣으세요.
          </p>
          <label>
            이메일
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <label>
            관리자 초대 링크
            <input
              type="text"
              required
              autoComplete="off"
              value={ticket}
              onChange={(e) => link(e.target.value)}
              placeholder="회원가입용 초대 링크 붙여넣기"
            />
          </label>
          <p>
            다음 화면에서 이메일 인증을 마치면 아이디, 이름, 닉네임, 비밀번호를
            설정할 수 있어요.
          </p>
          <button className="primary" disabled={busy || seconds > 0}>
            {busy
              ? "확인 중…"
              : seconds
                ? seconds + "초 후 다시 요청"
                : "가입 인증 메일 받기"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={(e) => {
              if (e.currentTarget.form.reportValidity()) signup(true);
            }}
          >
            이미 받은 인증 메일 사용
          </button>
          {advice && <Notice error={advice} />}
        </form>
      )}
      {!joining && (
        <p>
          가입할 때 인증한 이메일로 로그인합니다. 비밀번호는 로그인 후
          마이페이지에서 변경할 수 있어요. 신규 회원은 가입하기를 선택하세요.
        </p>
      )}
      {joining ? (
        <p role="status">{msg}</p>
      ) : db ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(sent);
          }}
        >
          <label>
            이메일
            <input
              required
              type="email"
              value={email}
              disabled={sent || busy}
              autoComplete="email"
              onChange={(e) => set(e.target.value)}
            />
          </label>
          {sent && <EmailProof value={code} onChange={otp} />}
          {advice && <p role="alert">{advice}</p>}
          <button disabled={busy || (!sent && seconds > 0)}>
            {busy
              ? "확인 중…"
              : sent
                ? "로그인"
                : seconds
                  ? "중복 요청 방지 · " + seconds + "초"
                  : "로그인 메일 받기"}
          </button>
          {!sent && (
            <button
              type="button"
              disabled={busy}
              onClick={(e) => {
                if (e.currentTarget.form.reportValidity()) {
                  send(true);
                  say("아직 열지 않은 최신 로그인 메일의 링크를 사용하세요.");
                }
              }}
            >
              아직 사용하지 않은 링크로 로그인
            </button>
          )}
          {sent && (
            <>
              <button
                type="button"
                disabled={busy || seconds > 0}
                onClick={() => submit(false)}
              >
                {seconds
                  ? "중복 요청 방지 · " + seconds + "초"
                  : "메일 다시 받기"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  send(false);
                  otp("");
                  say("");
                }}
              >
                이메일 수정
              </button>
            </>
          )}
          <p role="status">{msg}</p>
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
function Room({ place, uid }) {
  const kind = place.path.slice(1);
  const { rows, error, reload } = useRecords(
    kind === "portfolio" ? null : kind,
    uid,
  );
  return (
    <>
      <Interior
        place={place}
        signed
        works={
          kind === "portfolio"
            ? rows?.filter((r) => r.featured) || []
            : rows || []
        }
      />
      {error && <Notice error={error} retry={reload} />}
    </>
  );
}
export default function Archive() {
  const { pathname: path, state: locationState } = useLocation();
  const [joining, join] = useState(path === "/signup"),
    [complete, finish] = useState(false);
  const { user: sessionUser } = useContext(Account);
  const user = db ? sessionUser : { id: "local" };
  const [registration, status] = useState(null);
  useEffect(() => {
    if (!db || !user || !joining) return;
    let live = true;
    db.rpc("registration_status", {
      login_id: user.email,
      invitation: null,
    }).then(({ data }) => {
      if (live) status(data || "error");
    });
    return () => {
      live = false;
    };
  }, [user?.id, joining]);
  const listing = useLocation().search === "?view=list";
  const page = path.split("/")[1];
  const place = stops.find((s) => s.path === path);
  if (path === "/portfolio" && publicArtist && user === null)
    return <Navigate replace to={"/portfolio/" + publicArtist} />;
  if (place && !listing)
    return (
      <main className="archive gallery">
        {user ? (
          <Room place={place} uid={user.id} key={user.id} />
        ) : (
          <Interior place={place} signed={false} works={[]} />
        )}
      </main>
    );
  return (
    <main className="archive">
      <div className="paper" tabIndex={-1}>
        {user && !["login", "signup"].includes(page) && (
          <div className="bar links">
            <Link to="/">← 하늘섬</Link>
            {stops.map((s) => (
              <Link key={s.path} to={s.path}>
                {s.name}
              </Link>
            ))}
            <Link to="/calendar">캘린더</Link>
          </div>
        )}
        {!db && (
          <small>
            체험 모드 · 현재 브라우저에만 저장됩니다　
            <a href="/#/login">계정 로그인</a>
          </small>
        )}
        {user === undefined ? (
          <Notice text="접속 확인 중…" />
        ) : !user || (page === "login" && !db) ? (
          <Login joining={joining} join={join} />
        ) : db && joining && !registration ? (
          <Notice text="가입 상태를 확인하고 있어요." />
        ) : db && joining && registration === "ok" ? (
          <Register
            email={user.email}
            done={() => {
              finish(true);
              join(false);
            }}
          />
        ) : db && joining && registration !== "registered" ? (
          <>
            <p>회원가입 초대 링크를 열어 인증해 주세요.</p>
            <button onClick={() => db.auth.signOut()}>로그아웃</button>
          </>
        ) : db && ["signup", "login"].includes(page) ? (
          <Navigate replace to="/profile" state={{ complete }} />
        ) : ["login", "profile"].includes(page) ? (
          <>
            <h1>마이페이지</h1>
            {(complete || locationState?.complete) && <p>가입이 완료됐어요.</p>}
            <p>{user.email || "체험 사용자"}</p>
            {!db && (
              <a href="https://github.com/KMJ-lroise/Codyssey_1-2/archive/refs/heads/main.zip">
                소스 코드 내려받기
              </a>
            )}
            {db && (
              <>
                <LocalRecords key={user.id + "-local"} uid={user.id} />
                <AccountCheck key={user.id} uid={user.id} />
                <Shared />
              </>
            )}
            {db && <Link to={"/portfolio/" + user.id}>공개 페이지</Link>}
            {db && (
              <button
                onClick={() => {
                  clearDrafts(user.id);
                  db.auth.signOut();
                }}
              >
                로그아웃
              </button>
            )}
          </>
        ) : (
          <Records key={user.id} uid={user.id} path={path} />
        )}
      </div>
    </main>
  );
}
