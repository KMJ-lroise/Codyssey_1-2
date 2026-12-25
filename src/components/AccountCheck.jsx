import PasswordOption from "./PasswordOption";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/store";
import { diagnose } from "../lib/diagnose";
export default function AccountCheck({ uid }) {
  const [report, saveReport] = useState("");
  const [role, set] = useState(null),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    let active = true;
    db.from("members")
      .select("role,rights")
      .eq("uid", uid)
      .maybeSingle()
      .then(({ data, error }) => {
        if (active) set(error ? { role: "error" } : data || { role: "guest" });
      });
    return () => {
      active = false;
    };
  }, [uid]);
  if (!role) return <p>권한 확인 중…</p>;
  const admin = role.role === "admin",
    write = admin || (role.role === "member" && role.rights.includes("write"));
  return (
    <section>
      <h2>
        {
          {
            admin: "관리자 · 이메일 인증 완료",
            member: "승인된 회원",
            pending: "회원 승인 대기 중",
            guest: "초대 방문자",
            blocked: "이용 제한",
            error: "계정 정보를 가져오지 못했습니다.",
          }[role.role]
        }
      </h2>
      {(admin || role.role === "member") && <PasswordOption setup />}
      {admin && <Link to="/admin">초대 및 회원 관리</Link>}
      {write && (
        <details>
          <summary>내 저장소 점검</summary>
          <p>
            작은 비공개 기록 한 개와 시험 파일 한 개를 만들고 확인한 뒤
            지웁니다. 점검이 끝날 때까지 이 화면을 열어 두세요.
          </p>
          <button
            disabled={busy}
            onClick={async () => {
              wait(true);
              try {
                saveReport("");
                const steps = [];
                const errors = await diagnose(db, uid, say, (step) =>
                  steps.push("확인 · " + step),
                );
                saveReport(
                  [
                    "Frame 하늘섬 | Supabase 원격 저장소 점검",
                    location.origin + "/#/profile",
                    new Date().toISOString(),
                    errors.length ? "일부 확인 실패" : "전체 확인 완료",
                    ...steps,
                    ...errors,
                  ].join("\n"),
                );
                say(
                  errors.join(" ") ||
                    "정상입니다. 기록 저장·조회·수정·삭제, 비공개 설정과 파일 업로드·읽기·삭제를 확인했어요.",
                );
              } catch {
                say("연결을 확인해 주세요.");
              } finally {
                wait(false);
              }
            }}
          >
            {busy ? "확인 중…" : "저장소 점검 시작"}
          </button>
          <p role="status">{msg}</p>
          {report && !busy && (
            <>
              <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {report}
              </pre>
              <a
                download="frame-check.txt"
                href={
                  "data:text/plain;charset=utf-8," + encodeURIComponent(report)
                }
              >
                개인정보 없이 점검 결과 저장
              </a>
            </>
          )}
        </details>
      )}
    </section>
  );
}
