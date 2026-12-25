import { useEffect, useRef } from "react";
import { optics } from "../lib/optics";
export default function Orrery({ source }) {
  const ref = useRef();
  useEffect(() => {
    if (source.current?.width >= 1536)
      return optics(ref.current, source.current, false, true);
  }, [source]);
  return (
    <>
      <canvas className="brassOrbit" aria-hidden="true" ref={ref} />
      <svg aria-hidden="true" className="instrument" viewBox="0 0 1536 1024">
        <defs>
          <radialGradient id="lightStar">
            <stop stopColor="#fffde6" />
            <stop offset=".28" stopColor="#ffe58c" stopOpacity=".65" />
            <stop offset="1" stopColor="#ffc65a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle
          cx="850"
          cy="265"
          r="104"
          fill="url(#lightStar)"
          className="starFlare"
        />
        {[
          [664, 373],
          [699, 391],
          [722, 360],
          [969, 383],
          [997, 363],
          [1013, 394],
        ].map(([x, y]) => (
          <circle
            key={x}
            cx={x}
            cy={y}
            r="50"
            fill="url(#lightStar)"
            className="prismFlare"
          />
        ))}
      </svg>
    </>
  );
}
