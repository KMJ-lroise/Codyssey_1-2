import { useState } from "react";
import { db } from "../lib/store";
export default function Register({ email, invitation = null, done }) {
  const [busy, set] = useState(false),
    [msg, say] = useState("");
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget),
      login_id = f.get("login").trim(),
      password = f.get("password"),
      real_name = f.get("name").trim(),
      nickname_input = f.get("nickname").trim();
    if (!real_name || !nickname_input)
      return say("이름과 닉네임을 입력해 주세요.");
    if (
      login_id.toLowerCase() !== email.toLowerCase() &&
      !/^[-a-zA-Z0-9가-힣_.]{3,32}$/.test(login_id)
    )
      return say(
        "인증한 이메일 또는 한글, 영문, 숫자, 점, 밑줄, 붙임표로 만든 3~32자 아이디를 입력하세요.",
      );
    set(true);
    say("");
    try {
      const { data, error } = await db.auth.getUser();
      if (error || data.user.email.toLowerCase() !== email.toLowerCase())
        return say("인증한 이메일을 다시 확인해 주세요.");
      const status = await db.rpc("registration_status", {
        login_id,
        invitation,
      });
      if (status.data !== "ok")
        return say(
          {
            registered: "이미 가입한 계정이에요. 로그인해 주세요.",
            taken: "이미 사용 중인 아이디예요.",
            invite: "유효한 회원가입 초대 링크가 필요합니다.",
          }[status.data] ||
            "가입 정보를 확인하지 못했어요. 다시 시도해 주세요.",
        );
      const changed = await db.auth.updateUser({ password });
      if (changed.error && changed.error.code !== "same_password")
        return say(
          "비밀번호를 저장하지 못했어요. 인증 상태와 비밀번호를 확인하세요.",
        );
      const result = await db.rpc("register_artist", {
        login_id,
        real_name,
        nickname_input,
        invitation,
      });
      if (result.error)
        return say(
          "비밀번호는 저장됐어요. " +
            (result.error.code === "23505"
              ? "이미 가입한 계정이거나 사용 중인 아이디예요."
              : "가입 링크와 회원 권한을 확인해 주세요."),
        );
      done();
    } catch {
      say("연결 상태를 확인해 주세요.");
    } finally {
      set(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <h2>가입 정보 입력</h2>
      <p>인증한 이메일을 그대로 쓰거나 원하는 아이디로 바꿀 수 있어요.</p>
      <label>
        아이디
        <input
          required
          name="login"
          defaultValue={email}
          autoComplete="username"
        />
      </label>
      <label>
        비밀번호 (12자 이상)
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
        />
      </label>
      <label>
        이름
        <input name="name" required maxLength={60} />
      </label>
      <label>
        닉네임 · 게시물에 표시됩니다
        <input name="nickname" required maxLength={24} />
      </label>
      {invitation && (
        <>
          <label>
            <input type="checkbox" required /> 접근 관리를 위한 이름, IP, 방문
            시간과 열람 기록 수집에 동의합니다.
          </label>
          <label>
            <input type="checkbox" required /> 무단 복제 및 배포 금지 안내를
            확인했습니다.
          </label>
        </>
      )}
      <button className="primary" disabled={busy}>
        {busy ? "저장 중…" : "가입하기"}
      </button>
      <p role="alert">{msg}</p>
    </form>
  );
}
