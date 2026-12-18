import { useState } from "react";
import { Link } from "react-router-dom";
import { today } from "../lib/store";
export default function Calendar({ rows }) {
  const [day, pick] = useState(today());
  const [y, m] = day.split("-").map(Number);
  const items = rows.flatMap((x) => [
    x,
    ...x.entries.map((e) => ({
      ...x,
      date: e.date,
      title: x.title + " · " + e.name,
    })),
  ]);
  const selected = items.filter((x) => x.date === day);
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
      <div className="calendar">
        {[..."일월화수목금토"].map((w) => (
          <b key={w}>{w}</b>
        ))}
        {Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => {
          const date = today(new Date(y, m - 1, i + 1)),
            matches = items.filter((x) => x.date === date),
            a = matches.filter((x) => x.kind === "reviews").length,
            b = matches.length - a;
          return (
            <button
              key={date}
              style={
                !i
                  ? { gridColumnStart: new Date(y, m - 1, 1).getDay() + 1 }
                  : {}
              }
              aria-pressed={day === date}
              onClick={() => pick(date)}
            >
              {i + 1}
              <small>
                {a ? "🎞️" + a : ""} {b ? "🎬" + b : ""}
              </small>
            </button>
          );
        })}
      </div>
      <h2>
        {day} · {selected.length}건
      </h2>
      {selected.map((x, i) => (
        <Link key={i} to={"/" + x.kind + "/" + x.id}>
          {x.title}
        </Link>
      ))}
    </>
  );
}
