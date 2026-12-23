import { useState, useEffect } from "react";
const key = "reframe.mailRetry";
function read() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
export function useMailLimit() {
  const [limit, set] = useState(read);
  const [now, tick] = useState(Date.now);
  const seconds = Math.max(0, Math.ceil(((limit.until || 0) - now) / 1000));
  useEffect(() => {
    const sync = () => {
      set(read());
      tick(Date.now());
    };
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    const timer =
      seconds > 0 ? setInterval(() => tick(Date.now()), 1000) : null;
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, [seconds > 0]);
  function pause(error) {
    const quota =
      error?.code === "over_email_send_rate_limit" ||
      /email rate limit exceeded/i.test(error?.message || "");
    const start = Date.now();
    // Prevent repeated immediate sends. The server does not give an exact reset time.
    const next = { until: start + 60000, advice: quota ? start + 3600000 : 0 };
    tick(start);
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }
  const advice =
    limit.advice > now
      ? "발송 한도를 다 써서 새 메일이 보내지지 않았어요. 기본 한도는 사이트 전체에서 한 시간에 2통입니다. 마지막 발송 시각을 모르면 " +
        new Date(limit.advice).toLocaleTimeString("ko-KR", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Seoul",
        }) +
        "(한국 시간) 이후 한 번만 요청해 보세요. 예상 시각이며 서버 상황에 따라 달라질 수 있어요."
      : "";
  return { seconds, pause, advice };
}
