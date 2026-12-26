import Interior from "../components/Interior";
import { stops } from "../lib/map";
import { Account } from "../hooks/useAccount";
import { useContext } from "react";
import Register from "../components/Register";
import { Tile, CollectionHeading } from "../components/Collection";
import { useMailLimit } from "../hooks/useMailLimit";
import EmailProof from "../components/EmailProof";
import { confirmMail } from "../lib/store";
import { useState, useEffect, useRef } from "react";
import { useLocation, useParams, Link } from "react-router-dom";
import { db } from "../lib/store";
import { Cover, Notice, Field } from "../components/Fields";
import Player, { TimeText, formatTime, parseVideo } from "../components/Player";
import { exposed } from "../components/Sharing";
async function checked(q) {
  if (!db) throw Error();
  const { data, error } = await q;
  if (error) throw error;
  return data;
}
function Remote({ query, children, refresh }) {
  const [result, set] = useState(null),
    [error, warn] = useState(false);
  const latest = useRef(0);
  function load() {
    const job = ++latest.current;
    warn(false);
    query()
      .then((rows) => {
        if (job === latest.current) set(rows);
      })
      .catch(() => {
        if (job === latest.current) warn(true);
      });
  }
  useEffect(() => {
    load();
    if (!refresh) return;
    const timer = setInterval(load, 30000);
    window.addEventListener("focus", load);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, []);
  return error ? (
    <Notice
      error="접근할 수 없습니다. 권한과 연결 상태를 확인하세요."
      retry={load}
    />
  ) : result === null ? (
    <Notice text="불러오는 중…" />
  ) : (
    children(result, load)
  );
}
const rights = {
  team: "공동 작업",
  write: "개인 기록",
  read: "열람",
  feedback: "피드백",
};
const origin = () =>
  location.origin +
  location.pathname.split("/admin")[0].split("/profile")[0] +
  (location.hash.startsWith("#/") ? "#" : "");
const invitationURL = (token) =>
  origin().replace(/\/$/, "") + "/invite/" + token;
function InviteAddress({ address }) {
  const ref = useRef();
  const [message, say] = useState("");
  return (
    <div className="bar">
      <input
        ref={ref}
        aria-label="초대 주소"
        readOnly
        value={address}
        onFocus={(e) => e.target.select()}
      />
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(address);
            say("복사했어요. 초대할 분에게만 보내세요.");
          } catch {
            ref.current.select();
            say("선택된 주소를 복사하세요.");
          }
        }}
      >
        초대 링크 복사
      </button>
      <small role="status">{message}</small>
    </div>
  );
}
function Admin() {
  const { user } = useContext(Account);
  if (user === undefined) return <Notice text="계정을 확인하고 있어요." />;
  if (!user) return <Link to="/login">관리자로 로그인하기</Link>;
  return <AdminPanel key={user.id} />;
}
function AdminPanel() {
  const { user } = useContext(Account);
  const [specific, restrict] = useState(false);
  const [issuing, issue] = useState(false);
  const [only, pick] = useState(""),
    [mode, kind] = useState("열람용"),
    [policy, method] = useState("지정 이메일"),
    [email, mail] = useState(""),
    [expires, end] = useState(""),
    [url, link] = useState("");
  const [msg, say] = useState("");
  async function run(q, reload) {
    try {
      await checked(q.select().single());
      reload();
      say("저장했습니다.");
    } catch {
      say("변경하지 못했습니다.");
    }
  }
  return (
    <Remote refresh query={() => checked(db.rpc("allowed", { cap: "admin" }))}>
      {(ok) =>
        !ok ? (
          <Notice text="관리자 권한이 필요합니다." />
        ) : (
          <Remote
            query={() =>
              Promise.all(
                ["members", "invites", "visits", "records"].map((t) =>
                  checked(
                    t === "visits"
                      ? db
                          .from(t)
                          .select("*")
                          .order("at", { ascending: false })
                          .limit(100)
                      : t === "records"
                        ? db
                            .from(t)
                            .select("id,body")
                            .eq("owner", user.id)
                            .limit(1000)
                        : db.from(t).select("*").limit(1000),
                  ),
                ),
              )
            }
          >
            {([members, invites, visits, records], reload) => (
              <>
                <h2>초대장 발급</h2>
                <div className="inviteFields">
                  <Field
                    label="초대 범위"
                    value={mode}
                    options={["열람용", "회원가입용"]}
                    onChange={(v) => {
                      kind(v);
                      link("");
                    }}
                  />
                  {mode === "열람용" && (
                    <>
                      <label>
                        추가 열람 범위
                        <select
                          value={specific ? "one" : "all"}
                          onChange={(e) => {
                            restrict(e.target.value === "one");
                            pick("");
                            link("");
                          }}
                        >
                          <option value="all">초대 공개 작품 전체</option>
                          <option value="one">작품 한 개 지정</option>
                        </select>
                      </label>
                      {specific && (
                        <label>
                          열람할 작품
                          <select
                            value={only}
                            onChange={(e) => {
                              pick(e.target.value);
                              link("");
                            }}
                          >
                            <option value="">작품을 선택하세요</option>
                            {records
                              .filter((r) => r.body.access === "초대 공개")
                              .map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.body.title} ·{" "}
                                  {r.body.kind === "reviews" ? "감상" : "영상"}{" "}
                                  · {r.body.date}
                                </option>
                              ))}
                          </select>
                        </label>
                      )}
                      <small>
                        전체 공개 작품은 누구나 볼 수 있고 비공개 작품은
                        초대로도 열리지 않아요. 작품별 공개 기간은 그대로
                        적용됩니다.
                      </small>
                      {!records.some((r) => r.body.access === "초대 공개") && (
                        <p>
                          지정할 작품이 없습니다. 내 기록의 공개 범위를 ‘초대
                          공개’로 저장한 뒤 다시 열어 주세요.
                        </p>
                      )}
                    </>
                  )}
                  <Field
                    label="인증 방식"
                    value={policy}
                    options={["지정 이메일", "최초 이메일"]}
                    onChange={method}
                  />
                  {policy === "지정 이메일" ? (
                    <Field
                      label="이메일"
                      type="email"
                      value={email}
                      onChange={mail}
                    />
                  ) : (
                    <p>링크를 먼저 인증하고 입장한 사람에게 연결됩니다.</p>
                  )}
                  <Field
                    label="종료 시각 · 한국 시간 (공란은 무제한)"
                    type="datetime-local"
                    value={expires}
                    onChange={end}
                  />
                  <button
                    disabled={
                      issuing ||
                      (mode === "열람용" &&
                        specific &&
                        !records.some(
                          (r) => r.id === only && r.body.access === "초대 공개",
                        ))
                    }
                    onClick={async () => {
                      try {
                        issue(true);
                        link("");
                        say("");
                        if (
                          expires &&
                          Date.parse(expires + ":00+09:00") <= Date.now()
                        )
                          return say("종료 시각은 지금보다 뒤로 정하세요.");
                        if (policy === "지정 이메일" && !email.includes("@"))
                          return say("이메일을 확인하세요.");
                        const data = await checked(
                          db
                            .from("invites")
                            .insert({
                              only_record:
                                mode === "열람용" && only ? only : null,
                              mode: mode === "열람용" ? "guest" : "member",
                              email:
                                policy === "지정 이메일" ? email.trim() : null,
                              expires: expires ? expires + ":00+09:00" : null,
                            })
                            .select()
                            .single(),
                        );
                        link(invitationURL(data.token));
                        reload();
                      } catch {
                        say("초대장을 발급하지 못했습니다.");
                      } finally {
                        issue(false);
                      }
                    }}
                  >
                    {issuing ? "발급 중…" : "링크 만들기"}
                  </button>
                </div>
                {url && <InviteAddress key={url} address={url} />}
                <p role="status">{msg}</p>
                <h3>발급한 초대장 · {invites.length}</h3>
                {invites.map((i) => {
                  const expired =
                    i.expires && Date.parse(i.expires) <= Date.now();
                  const address = invitationURL(i.token);
                  return (
                    <section key={i.token}>
                      <b>
                        {i.mode === "member" ? "회원가입용" : "열람용"} ·{" "}
                        {i.email || "최초 이메일"}
                      </b>
                      <p>
                        {i.revoked
                          ? "취소됨"
                          : expired
                            ? "기간 만료"
                            : i.claimed
                              ? "사용함"
                              : "대기 중"}{" "}
                        ·{" "}
                        {i.expires
                          ? new Date(i.expires).toLocaleString("ko-KR", {
                              timeZone: "Asia/Seoul",
                            }) + "까지 (한국 시간)"
                          : "기간 제한 없음"}
                      </p>
                      {i.only_record && (
                        <p>
                          작품 ·{" "}
                          {records.find((r) => r.id === i.only_record)?.body
                            .title || "지정 작품"}
                        </p>
                      )}
                      {!i.revoked &&
                        !expired &&
                        !i.claimed &&
                        url !== address && (
                          <details>
                            <summary>발급한 주소 보기</summary>
                            <InviteAddress address={address} />
                          </details>
                        )}
                      <button
                        disabled={
                          i.revoked ||
                          expired ||
                          !!(i.claimed && i.mode === "member")
                        }
                        onClick={() => {
                          if (url === address) link("");
                          return run(
                            db
                              .from("invites")
                              .update({ revoked: true })
                              .eq("token", i.token),
                            reload,
                          );
                        }}
                      >
                        {i.revoked ? "취소됨" : "초대 취소"}
                      </button>
                    </section>
                  );
                })}
                <details className="adminSection">
                  <summary>
                    회원 승인 · 대기{" "}
                    {members.filter((m) => m.role === "pending").length}명
                  </summary>
                  <button type="button" onClick={reload}>
                    회원 새로고침
                  </button>
                  {!members.some((m) => m.role !== "admin") && (
                    <p>
                      아직 승인할 회원이 없어요. 초대받은 사람이 가입 정보를
                      저장하면 여기에 표시됩니다.
                    </p>
                  )}
                  {members
                    .filter((m) => m.role !== "admin")
                    .map((m) => (
                      <form
                        key={m.uid + m.role + m.rights.join()}
                        onSubmit={(e) => {
                          e.preventDefault();
                          run(
                            db
                              .from("members")
                              .update({
                                rights: new FormData(e.target).getAll("cap"),
                                role: "member",
                              })
                              .eq("uid", m.uid),
                            reload,
                          );
                        }}
                      >
                        <b>
                          {m.name} ·{" "}
                          {
                            {
                              member: "승인 완료",
                              pending: "승인 대기",
                              blocked: "차단됨",
                            }[m.role]
                          }
                        </b>
                        {Object.keys(rights).map((k) => (
                          <label key={k}>
                            <input
                              type="checkbox"
                              name="cap"
                              value={k}
                              defaultChecked={m.rights.includes(k)}
                            />
                            {rights[k]}
                          </label>
                        ))}
                        <button>권한 저장 및 승인</button>
                        <button
                          type="button"
                          onClick={() =>
                            run(
                              db
                                .from("members")
                                .update({ role: "blocked", rights: [] })
                                .eq("uid", m.uid),
                              reload,
                            )
                          }
                        >
                          차단
                        </button>
                      </form>
                    ))}
                </details>
                <details className="adminSection">
                  <summary>방문 기록 · {visits.length}건</summary>
                  <p>
                    최근 90일의 열람 초대 입장과 작품 열람을 최신순으로 최대
                    100건 표시합니다. 일반 홈페이지 방문은 집계하지 않아요.
                  </p>
                  <button type="button" onClick={reload}>
                    기록 새로고침
                  </button>
                  {!visits.length && <p>아직 기록된 방문이 없습니다.</p>}
                  {visits.map((v) => (
                    <p key={v.id}>
                      {v.name} ·{" "}
                      {v.record_id
                        ? records.find((r) => r.id === v.record_id)?.body
                            .title || "작품 열람"
                        : "입장"}{" "}
                      · {v.ip || "IP 정보 없음"} ·{" "}
                      {new Date(v.at).toLocaleString()}
                    </p>
                  ))}
                </details>
              </>
            )}
          </Remote>
        )
      }
    </Remote>
  );
}
function Invitation({ token }) {
  const initialEmail = useLocation().state?.verificationEmail || "";
  const { seconds, advice, pause } = useMailLimit();
  const [email, mail] = useState(initialEmail),
    [code, verify] = useState(""),
    [name, type] = useState(""),
    [phase, next] = useState(initialEmail ? 1 : 0),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    if (phase !== 1) return;
    const { data } = db.auth.onAuthStateChange((event, session) => {
      if (session?.user.email?.toLowerCase() === email.trim().toLowerCase())
        next(2);
    });
    return () => data.subscription.unsubscribe();
  }, [phase, email]);
  const ticket = useRef(),
    [artist, choose] = useState("");
  async function advance(e) {
    e.preventDefault();
    if (busy || (!phase && seconds)) return;
    wait(true);
    warn("");
    try {
      if (!phase)
        await checked(
          db.auth.signInWithOtp({
            email,
            options: {
              data: { invite: token },
              emailRedirectTo: location.origin + "/",
            },
          }),
        );
      if (!phase) pause();
      if (phase === 1) await checked(confirmMail(email, code));
      if (phase === 2 && !name.trim()) throw Error();
      if (phase === 3)
        await checked(
          db.rpc("claim_invitation", {
            code: token,
            display_name: name,
            agreed: true,
          }),
        );
      if (phase === 3)
        choose(await checked(db.rpc("artist_for_invite", { code: token })));
      next(phase + 1);
      if (phase === 2)
        requestAnimationFrame(() =>
          ticket.current?.scrollIntoView({ behavior: "smooth" }),
        );
    } catch (err) {
      if (!phase && err.status === 429) {
        pause(err);
        warn(
          err.code === "over_email_send_rate_limit"
            ? ""
            : "메일 요청이 제한됐어요. 잠시 기다려 주세요.",
        );
        return;
      }
      warn(
        "인증할 수 없습니다. 초대 대상, 유효기간과 최신 메일의 링크 또는 인증번호를 확인하세요.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <Remote query={() => checked(db.rpc("invite_info", { code: token }))}>
      {([v]) =>
        !v ? (
          <Notice text="유효한 초대장이 아닙니다." />
        ) : phase === 2 && v.mode === "member" ? (
          <Register
            email={email.trim()}
            invitation={token}
            done={() => next(4)}
          />
        ) : phase === 4 ? (
          <>
            <p>
              {v.mode === "guest"
                ? "입장했습니다."
                : "가입이 완료됐어요. 관리자의 승인을 기다리고 있어요."}
            </p>
            {artist && (
              <Link to={"/portfolio/" + artist}>작품 보러 가기　</Link>
            )}
            <Link to="/">홈으로</Link>
          </>
        ) : (
          <form onSubmit={advance}>
            <h1>
              {v.mode === "member"
                ? "회원가입 · 이메일 인증"
                : "특별한 초대장이 도착했습니다."}
            </h1>
            {phase === 0 && (
              <>
                <p>
                  초대장의 주인을 확인할 수 있도록 이메일을 입력해 주세요.
                  메일의 인증 링크를 복사해 다음 화면에 붙여 넣으세요. 이메일은
                  인증과 접근 관리에 사용합니다.
                </p>
                <Field
                  label="이메일"
                  value={email}
                  type="email"
                  onChange={mail}
                  required
                />
              </>
            )}
            {phase === 1 && (
              <>
                <p>{email} 주소로 받은 최신 인증 메일을 확인하세요.</p>
                <EmailProof value={code} onChange={verify} />
              </>
            )}
            {phase === 2 && (
              <Field
                label="어떤 이름으로 불러드릴까요?"
                value={name}
                onChange={type}
                required
              />
            )}
            {phase === 3 && (
              <section ref={ticket}>
                <h2>방문을 환영합니다, {name}님.</h2>
                <p>
                  이메일 인증을 마쳤습니다. 입장할 때 초대 권한을 확인합니다.
                </p>
                <p>
                  초대 유효기간 ·{" "}
                  {v.expires
                    ? new Date(v.expires).toLocaleString() + "까지"
                    : "무제한"}
                </p>
                <p>
                  작품 보호 및 접근 관리를 위해 이름, 접속 IP(제공되는 경우),
                  방문 시간과 열람한 작품 번호를 기록합니다. 동의를 거부하면
                  입장이 제한됩니다.
                </p>
                <label>
                  <input required type="checkbox" /> 개인정보 수집 및 이용에
                  동의합니다.
                </label>
                <label>
                  <input required type="checkbox" /> 무단 복제 및 배포 금지
                  안내를 확인했습니다.
                </label>
              </section>
            )}
            {phase === 1 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  next(0);
                  verify("");
                  warn("");
                }}
              >
                이메일 수정 또는 다시 요청
              </button>
            )}
            {!phase && advice && <Notice error={advice} />}
            {!phase && (
              <button
                type="button"
                disabled={busy}
                onClick={(e) => {
                  if (e.currentTarget.form.reportValidity()) {
                    warn("");
                    next(1);
                  }
                }}
              >
                이미 받은 인증 메일 사용
              </button>
            )}
            {error && <Notice error={error} />}
            <button
              className={phase === 3 ? "ticket" : "primary"}
              disabled={busy || (!phase && seconds > 0)}
            >
              {busy
                ? "확인 중…"
                : [
                    seconds
                      ? "중복 요청 방지 · " + seconds + "초"
                      : "인증 메일 받기",
                    "인증하기",
                    "이름 확인",
                    "✦　입장하기　┊ ADMIT ONE",
                  ][phase]}
            </button>
          </form>
        )
      }
    </Remote>
  );
}
export function Team({ item, uid }) {
  const [msg, say] = useState("");
  return (
    <Remote
      query={() =>
        Promise.all([
          checked(
            db
              .from("members")
              .select("uid,name")
              .eq("role", "member")
              .contains("rights", ["team"]),
          ),
          checked(db.from("team").select().eq("record_id", item.id)),
        ])
      }
    >
      {([members, assigned], reload) => (
        <details>
          <summary>공동 작업자 지정</summary>
          {!members.length && <p>공동 작업 권한을 승인받은 회원이 없어요.</p>}
          {members
            .filter((m) => m.uid !== uid)
            .map((m) => (
              <label key={m.uid}>
                <input
                  type="checkbox"
                  checked={assigned.some((a) => a.member_id === m.uid)}
                  onChange={async (e) => {
                    const pair = { record_id: item.id, member_id: m.uid };
                    try {
                      await checked(
                        e.target.checked
                          ? db.from("team").insert(pair)
                          : db.from("team").delete().match(pair),
                      );
                      reload();
                    } catch {
                      say("권한을 변경할 수 없습니다.");
                    }
                  }}
                />
                {m.name}
              </label>
            ))}
          <p>{msg}</p>
        </details>
      )}
    </Remote>
  );
}
function PublicNavigation({ artist, wanted }) {
  const base = "/portfolio/" + artist;
  return (
    <div className="bar links">
      <Link to={base + "?view=list"}>← 전체 목록</Link>
      <Remote
        refresh
        query={() =>
          checked(
            db
              .rpc("showcase", { artist, wanted: null })
              .select("id")
              .order("id"),
          )
        }
      >
        {(rows) => {
          const i = rows.findIndex((r) => r.id === wanted);
          if (i < 0) return null;
          return (
            <>
              {i > 0 && <Link to={base + "/" + rows[i - 1].id}>이전 작품</Link>}
              <span>
                {i + 1} / {rows.length}
              </span>
              {i < rows.length - 1 && (
                <Link to={base + "/" + rows[i + 1].id}>다음 작품</Link>
              )}
            </>
          );
        }}
      </Remote>
    </div>
  );
}
function SharedWork({ id, body, artist }) {
  const finalPlayer = useRef();
  const [failed, fail] = useState(false);
  const finalApi = body.finalFile || parseVideo(body.film) ? finalPlayer : null;
  useEffect(() => {
    db.auth
      .getSession()
      .then(({ data }) => {
        if (data.session) return db.rpc("record_visit", { r: id });
      })
      .catch(() => {});
  }, [id]);
  return (
    <section className="protected">
      <small>Frame 하늘섬 · 무단 복제 및 배포 금지</small>
      <h2>{body.title}</h2>
      {body.byline && <small>글 · {body.byline}</small>}
      {body.cover && (
        <div className="cover">
          <Cover item={body} />
        </div>
      )}
      {Object.entries(body)
        .filter(
          ([k, v]) =>
            v &&
            ![
              "id",
              "byline",
              "kind",
              "entries",
              "title",
              "film",
              "cover",
              "finalFile",
            ].includes(k),
        )
        .map(([k, v]) => (
          <p key={k}>
            {exposed[k] || k} · {v}
          </p>
        ))}
      {failed && <Notice error="영상 재생이 제한되어 있습니다." />}
      {(body.finalFile || parseVideo(body.film)) && (
        <Player
          key={body.finalFile || body.film}
          entry={{ link: body.film, video: body.finalFile }}
          api={finalPlayer}
          onError={() => fail(true)}
        />
      )}
      {artist && (
        <Remote
          query={async () =>
            (await db.auth.getSession()).data.session
              ? checked(db.rpc("allowed", { cap: "feedback" }))
              : false
          }
        >
          {(ok) =>
            ok ? (
              <Discussion record={id} owner={false} finalApi={finalApi} />
            ) : null
          }
        </Remote>
      )}
      {!artist && (
        <Discussion
          record={id}
          finalApi={finalApi}
          entries={body.entries}
          owner={false}
        />
      )}
    </section>
  );
}
export function Shared({ artist, wanted }) {
  const listing = useLocation().search === "?view=list";
  const { user } = useContext(Account);
  if (user === undefined) return <Notice text="접속 확인 중…" />;
  return (
    <Remote
      key={user?.id || "guest"}
      refresh
      query={() =>
        checked(
          db
            .rpc("showcase", {
              artist: artist || null,
              wanted: wanted || null,
            })
            .order("id"),
        )
      }
    >
      {(rows) =>
        artist && !wanted && !listing ? (
          <Interior
            place={stops[1]}
            signed
            works={rows.map((r) => ({ ...r.body, id: r.id }))}
            publicOwner={artist}
          />
        ) : (
          <>
            <div
              className={artist && !wanted ? "paper" : "sharedContent"}
              tabIndex={-1}
            >
              {artist && !wanted && (
                <div className="bar links">
                  <Link to="/">하늘섬</Link>
                  <Link to={user ? "/profile" : "/login"}>
                    {user ? "마이페이지" : "로그인"}
                  </Link>
                </div>
              )}
              {artist && !wanted ? (
                <CollectionHeading
                  kind="portfolio"
                  title="공개 작품"
                  count={rows.length}
                  total={rows.length}
                />
              ) : !artist ? (
                <h1>공동 작업 · {rows.length}</h1>
              ) : null}
              {!rows.length && <Notice text="열람 가능한 작품이 없습니다." />}
              {artist && !wanted ? (
                <div className="shelf portfolio">
                  {rows.map(({ id, body }) => (
                    <Tile
                      key={id}
                      item={body}
                      to={"/portfolio/" + artist + "/" + id}
                    />
                  ))}
                </div>
              ) : (
                <>
                  {artist && (
                    <PublicNavigation artist={artist} wanted={wanted} />
                  )}
                  {rows.map((row) => (
                    <SharedWork key={row.id} {...row} artist={artist} />
                  ))}
                </>
              )}
            </div>
          </>
        )
      }
    </Remote>
  );
}
function FeedbackChart({ notes, label }) {
  const total = notes.length;
  return (
    <section className="feedbackChart">
      <strong>
        {label} · 의견 {total}개
      </strong>
      {total === 0 ? (
        <p>이 범위에 등록된 의견이 없어요.</p>
      ) : (
        ["수정 사항 반영", "제안 참고", "검토 중"].map((state) => {
          const count = notes.filter((n) => n.state === state).length;
          return (
            <div key={state}>
              <span>{state}</span>
              <progress aria-label={state} value={count} max={total} />
              <span>
                {count}건 · {Math.round((count * 100) / total)}%
              </span>
            </div>
          );
        })
      )}
    </section>
  );
}
export function Discussion({ record, owner, entries = [], finalApi }) {
  const api = useRef(),
    [request, seek] = useState(null),
    [version, pick] = useState(""),
    [all, toggle] = useState(false);
  const options = [
    { id: record, name: "프로젝트 일반" },
    ...entries.filter((e) => e.teamVideo),
  ];
  const active = options.find((e) => e.id === version) || options.at(-1);
  function change(id) {
    pick(id);
    seek(null);
    say("");
  }

  const [drafts, setDrafts] = useState({}),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  const text = drafts[active.id] || "";
  function type(value) {
    setDrafts((old) => ({
      ...old,
      [active.id]:
        typeof value === "function" ? value(old[active.id] || "") : value,
    }));
  }
  async function run(q, load, posting = false) {
    if (busy) return;
    wait(true);
    say("");
    try {
      await checked(q.select("id").single());
      if (posting) {
        type("");
        say("의견을 등록했어요.");
      }
      load();
    } catch {
      say("저장하지 못했어요. 연결과 공동 작업 권한을 확인하세요.");
    } finally {
      wait(false);
    }
  }
  return (
    <Remote
      refresh
      query={() =>
        checked(
          db.from("feedback").select().eq("record_id", record).order("created"),
        )
      }
    >
      {(notes, load) => (
        <section>
          <h3>공동 작업 의견</h3>
          <FeedbackChart
            notes={notes.filter((n) => all || n.version_id === active.id)}
            label={all ? "프로젝트 전체" : active.name}
          />

          <div className="bar">
            {options.map((o) => (
              <button
                key={o.id}
                aria-pressed={o.id === active.id}
                onClick={() => change(o.id)}
              >
                {o.name}
              </button>
            ))}
          </div>
          {active.id !== record && (
            <Player
              key={active.id}
              api={api}
              entry={active}
              request={request}
              onError={() => say("영상을 재생할 수 없습니다.")}
            />
          )}
          <label>
            <input
              type="checkbox"
              checked={all}
              onChange={() => toggle(!all)}
            />
            전체 의견 보기
          </label>
          {notes
            .filter((n) => all || n.version_id === active.id)
            .map((n) => (
              <div key={n.id}>
                <p>
                  {options.find((o) => o.id === n.version_id)?.name ||
                    "이전 버전"}{" "}
                  ·{" "}
                  <TimeText
                    text={n.text}
                    seek={(seconds) => {
                      if (options.some((o) => o.id === n.version_id)) {
                        change(n.version_id);
                        if (n.version_id === record) {
                          if (finalApi?.current) finalApi.current.seek(seconds);
                          else
                            say("연결된 영상이 없거나 아직 준비되지 않았어요.");
                        } else seek({ seconds });
                      }
                    }}
                  />{" "}
                  · {n.read ? "읽음" : "읽기 전"} · {n.state}
                </p>
                {owner &&
                  ["읽음", "수정 사항 반영", "제안 참고"].map((s, i) => (
                    <label key={s}>
                      <input
                        type="checkbox"
                        disabled={busy}
                        checked={i ? n.state === s : n.read}
                        onChange={(e) =>
                          run(
                            db
                              .from("feedback")
                              .update(
                                i
                                  ? {
                                      state: e.target.checked ? s : "검토 중",
                                      read: true,
                                    }
                                  : { read: e.target.checked },
                              )
                              .eq("id", n.id),
                            load,
                          )
                        }
                      />
                      {s}
                    </label>
                  ))}
              </div>
            ))}
          {(active.id !== record || finalApi) && (
            <button
              onClick={async () => {
                try {
                  let n = await (
                    active.id === record ? finalApi : api
                  ).current.time();
                  if (!Number.isFinite(n)) throw Error();
                  type((t) => t + " " + formatTime(n) + " ");
                } catch {
                  say("영상이 준비되지 않았습니다.");
                }
              }}
            >
              재생 시간 넣기
            </button>
          )}
          <Field
            label={active.name + "에 의견 작성"}
            type="memo"
            disabled={busy}
            maxLength={4000}
            value={text}
            onChange={type}
          />
          <button
            disabled={busy || !text.trim()}
            onClick={() =>
              run(
                db.from("feedback").insert({
                  record_id: record,
                  version_id: active.id,
                  text: text.trim(),
                }),
                load,
                true,
              )
            }
          >
            {busy ? "저장 중…" : "의견 등록"}
          </button>
          <p role="status">{msg}</p>
        </section>
      )}
    </Remote>
  );
}
export default function Access() {
  const isAdminPage = useLocation().pathname.replace(/\/$/, "") === "/admin";
  const { token, username, id } = useParams();
  if (db && username && !id)
    return (
      <main className="archive gallery">
        <Shared artist={username} />
      </main>
    );
  return (
    <main className="archive">
      <div className={isAdminPage ? "paper adminPaper" : "paper"}>
        {!isAdminPage && <Link to="/">하늘섬</Link>}
        {!db ? (
          <Notice text="계정과 초대 관리는 Supabase 연결 후 사용할 수 있습니다. 체험 모드에서는 개인 정보를 수집하지 않습니다." />
        ) : token ? (
          <Invitation token={token} />
        ) : username ? (
          <Shared artist={username} wanted={id} />
        ) : (
          <Admin />
        )}
      </div>
    </main>
  );
}
