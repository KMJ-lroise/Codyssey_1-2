import { Film, Clapperboard } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { today } from "../lib/store";
export default function Calendar({ rows }) {
  const nav = useNavigate();
  const day = useLocation().state?.day || today();
  const pick = (day) => nav("/calendar", { replace: true, state: { day } });
  const [y, m] = day.split("-").map(Number);
  const items = rows.flatMap((x) => [
    x,
    ...(x.entries || []).map((e) => ({
      ...x,
      date: e.date,
      note: e.id,
      title: x.title + " · " + e.name,
    })),
  ]);
  const byDay = new Map();
  let reviews = 0,
    projects = 0;
  for (const x of items) {
    if (!x.date?.startsWith(day.slice(0, 7))) continue;
    if (!byDay.has(x.date)) byDay.set(x.date, []);
    byDay.get(x.date).push(x);
    if (x.kind === "reviews") reviews++;
    else projects++;
  }
  const selected = byDay.get(day) || [];
  function change(delta) {
    pick(today(new Date(y, m - 1 + delta, 1)));
  }
  return (
    <>
      <h1>기록 캘린더</h1>
      <div className="bar">
        <button onClick={() => change(-1)}>이전 달</button>
        <b>
          {y}년 {m}월
        </b>
        <button onClick={() => change(1)}>다음 달</button>
        <button onClick={() => pick(today())}>오늘</button>
      </div>
      <div className="calendarLegend">
        <span>
          <Film size={16} />
          감상 기록 {reviews}건
        </span>
        <span>
          <Clapperboard size={16} className="clap" />
          영상 기록·노트 {projects}건
        </span>
      </div>
      <div className="calendar">
        {[..."일월화수목금토"].map((w) => (
          <b key={w}>{w}</b>
        ))}
        {Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => {
          const date = today(new Date(y, m - 1, i + 1)),
            matches = byDay.get(date) || [],
            a = matches.filter((x) => x.kind === "reviews").length,
            b = matches.length - a;
          return (
            <button
              key={date}
              aria-label={
                date + " 감상 기록 " + a + "건, 영상 기록 " + b + "건"
              }
              style={
                !i
                  ? { gridColumnStart: new Date(y, m - 1, 1).getDay() + 1 }
                  : {}
              }
              aria-pressed={day === date}
              onClick={() => pick(date)}
            >
              {i + 1}
              <span className="counts">
                {a > 0 && (
                  <span>
                    <Film size={13} />
                    {a}
                  </span>
                )}
                {b > 0 && (
                  <span>
                    <Clapperboard className="clap" size={13} />
                    {b}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <h2>
        {day} · {selected.length}건
      </h2>
      {!selected.length && <p>이날은 아직 기록이 없어요.</p>}
      <div className="calendarLinks">
        {selected.map((x, i) => (
          <Link
            key={i}
            to={"/" + x.kind + "/" + x.id}
            state={{ day, note: x.note }}
          >
            {x.kind === "reviews" ? (
              <Film size={16} />
            ) : (
              <Clapperboard size={16} />
            )}
            {x.title}
          </Link>
        ))}
      </div>
    </>
  );
}
