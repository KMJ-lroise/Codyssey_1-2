import { useState } from "react";
import { db } from "../lib/store";
async function login(handle, password) {
  if (handle.includes("@"))
    return db.auth.signInWithPassword({ email: handle, password });
  const { data, error } = await db.functions.invoke("artist-login", {
    body: { handle, password },
  });
  if (error) return { error };
  return db.auth.setSession(data);
}
export default function PasswordOption({ setup = false, join }) {
  const [msg, say] = useState(""),
    [busy, wait] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget,
      fields = new FormData(form),
      password = fields.get("password");
    if (setup && password !== fields.get("again"))
      return say("입력한 비밀번호가 서로 달라요.");
    wait(true);
    say("");
    try {
      const { error } = setup
        ? await db.auth.updateUser({ password })
        : await login(fields.get("email").trim(), password);
      if (error)
        say(
          error.status === 429
            ? "잠시 후 다시 시도해 주세요."
            : setup
              ? "저장하지 못했습니다. 최근 로그인 상태와 비밀번호 조건을 확인하세요."
              : "아이디와 비밀번호를 확인하세요. 처음에는 이메일 인증이 필요해요.",
        );
      else {
        form.reset();
        say(
          setup
            ? "비밀번호를 변경했어요. 다음 로그인부터 새 비밀번호를 사용하세요."
            : "로그인했습니다.",
        );
      }
    } catch {
      say("연결을 확인해 주세요.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="credentials">
      <h2>{setup ? "비밀번호 변경" : "비밀번호로 로그인"}</h2>
      <p>
        {setup
          ? "12자 이상으로 정하세요. 다른 사이트에서 쓰지 않는 비밀번호를 권장해요."
          : "처음이라면 가입하기를 선택하세요. 기존 회원은 이메일 인증으로도 로그인할 수 있어요."}
      </p>
      <form onSubmit={submit}>
        {!setup && (
          <label>
            아이디 또는 이메일
            <input name="email" type="text" required autoComplete="username" />
          </label>
        )}
        <label>
          {setup ? "새 비밀번호" : "비밀번호"}
          <input
            type="password"
            required
            minLength={setup ? 12 : undefined}
            name="password"
            autoComplete={setup ? "new-password" : "current-password"}
          />
        </label>
        {setup && (
          <label>
            새 비밀번호 확인
            <input
              type="password"
              required
              name="again"
              autoComplete="new-password"
            />
          </label>
        )}
        <button disabled={busy}>
          {busy ? "확인 중…" : setup ? "비밀번호 변경하기" : "로그인하기"}
        </button>
        {!setup && (
          <button type="button" onClick={join}>
            가입하기
          </button>
        )}
        <p role="status">{msg}</p>
      </form>
    </section>
  );
}
