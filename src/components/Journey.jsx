import { useEffect, useRef } from "react";
import { stops } from "../lib/map";
export function Atmosphere() {
  return (
    <>
      <svg className="atmos" viewBox="0 0 1536 1024" aria-hidden="true">
        <defs>
          <radialGradient id="mist">
            <stop stopColor="#ffe6ff" stopOpacity=".32" />
            <stop offset="1" stopColor="#eef5ff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {Array.from({ length: 132 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 307.2 + i * 23) % 1536}
            cy={60 + ((i * 331) % 900)}
            r={0.55 + (i % 6) * 0.26}
            fill="#fff5cb"
            className="glint"
            style={{
              animationDelay: -i * 0.33 + "s",
              animationDuration: 2.4 + (i % 5) + "s",
            }}
          />
        ))}
        <g className="vapour">
          {[0, 1, 2, 3].map((i) => (
            <ellipse
              key={i}
              cx={480 + i * 167}
              cy={840 - (i % 2) * 145}
              rx="240"
              ry="54"
              fill="url(#mist)"
            />
          ))}
        </g>
        <g className="drift">
          <ellipse cx="250" cy="790" rx="45" ry="16" fill="url(#mist)" />
        </g>
      </svg>
    </>
  );
}
export default function Journey({ index, finish }) {
  const ref = useRef();
  useEffect(() => {
    const timer = setTimeout(finish, 3000);
    ref.current?.focus();
    return () => clearTimeout(timer);
  }, [finish]);
  return (
    <div
      className={"journey scene" + index}
      role="dialog"
      aria-label={stops[index].place}
      onKeyDown={(e) => {
        if (e.key === "Escape") finish();
      }}
    >
      <div
        aria-hidden="true"
        className={"reveal " + stops[index].path.slice(1)}
      />
      {index === 0 && (
        <>
          {Array.from({ length: 8 }, (_, i) => (
            <i
              key={i}
              className="flyPage"
              style={{
                "--turn": i * 45 + "deg",
                animationDelay: i * 0.055 + "s",
              }}
            />
          ))}
        </>
      )}
      {index === 0 ? (
        <div className="leaves">
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} style={{ animationDelay: 112 * i + 340 + "ms" }} />
          ))}
        </div>
      ) : null}
      <button ref={ref} onClick={finish}>
        건너뛰기
      </button>
    </div>
  );
}
