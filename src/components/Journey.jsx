import Pages from "./Pages";
import { memo, useEffect, useRef } from "react";
import { stops } from "../lib/map";
export const Atmosphere = memo(function Atmosphere() {
  return (
    <>
      <svg className="atmos" viewBox="0 0 1536 1024" aria-hidden="true">
        <defs>
          <filter id="sparkHalo" x="-300%" y="-300%" width="700%" height="700%">
            <feGaussianBlur stdDeviation="2" />
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="mist">
            <stop stopColor="#ffe6ff" stopOpacity=".32" />
            <stop offset="1" stopColor="#eef5ff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {Array.from({ length: 223 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 307.2 + i * i * 23.75) % 1536}
            cy={60 + ((i * 331) % 900)}
            r={0.72 + (i % 6) * 0.28}
            fill="#fff5cb"
            className="glint"
            filter={i % 4 === 0 ? "url(#sparkHalo)" : undefined}
            style={{
              animationDelay: -i * i * 0.073 + "s",
              animationDuration: 1.7 + ((i * 2.71) % 5.8) + "s",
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
      </svg>
    </>
  );
});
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
      {index === 0 && <Pages motion enter />}
      <button ref={ref} onClick={finish}>
        건너뛰기
      </button>
    </div>
  );
}
