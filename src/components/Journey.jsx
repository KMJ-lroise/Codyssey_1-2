import { useEffect, useRef } from "react";
import { stops } from "../lib/map";
export function Atmosphere() {
  return (
    <svg className="atmos" viewBox="0 0 1536 1024" aria-hidden="true">
      <defs>
        <linearGradient id="fall" x2="0" y2="1">
          <stop stopColor="white" stopOpacity=".1" />
          <stop offset=".7" stopColor="#a7eaff" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="mist">
          <stop stopColor="#ffe6ff" stopOpacity=".32" />
          <stop offset="1" stopColor="#eef5ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {[
        [470, 725, 135],
        [570, 670, 150],
        [853, 526, 110],
        [1081, 731, 180],
        [1190, 752, 150],
        [815, 140, 44],
      ].map(([x, y, h]) => (
        <g key={x} transform={"translate(" + x + " " + y + ")"}>
          {Array.from({ length: 10 }, (_, i) => (
            <path
              key={i}
              stroke="url(#fall)"
              strokeWidth={1 + (i % 3)}
              strokeDasharray="10 42"
              d={"M" + (i - 5) * 2 + " 0q-3 22 1 " + h}
              className="stream"
              style={{ animationDelay: -i * 0.17 + "s" }}
            />
          ))}
        </g>
      ))}
      {Array.from({ length: 30 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 307.2 + i * 23) % 1536}
          cy={60 + ((i * 331) % 900)}
          r={1 + (i % 3) * 0.45}
          fill="#fff5cb"
          className="glint"
          style={{ animationDelay: -i * 0.33 + "s" }}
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
  );
}
export default function Journey({ index, finish }) {
  const ref = useRef();
  useEffect(() => {
    const timer = setTimeout(finish, 2100);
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
      {index === 0 ? (
        <div className="leaves">
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} style={{ animationDelay: 80 * i + "ms" }} />
          ))}
        </div>
      ) : index === 1 ? (
        <div className="orrery">
          {[0, 1, 2, 3].map((i) => (
            <i
              key={i}
              style={{ transform: "rotate(" + i * 45 + "deg) rotateX(68deg)" }}
            />
          ))}
        </div>
      ) : (
        <>
          <div className="reel" />
          <div className="lightbeam" />
          {Array.from({ length: 27 }, (_, i) => (
            <i
              className="bubble"
              key={i}
              style={{
                left: ((i * 37) % 100) + "%",
                animationDelay: i * 0.035 + "s",
              }}
            />
          ))}
        </>
      )}
      <button ref={ref} onClick={finish}>
        건너뛰기
      </button>
    </div>
  );
}
