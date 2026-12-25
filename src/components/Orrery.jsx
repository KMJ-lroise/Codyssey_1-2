import { useEffect, useRef } from "react";
import { stage } from "../lib/stage";
import { instrument } from "../lib/armillary";
export default function Orrery({ motion, entering }) {
  const ref = useRef(),
    speed = useRef(1);
  speed.current = entering ? 2.5 : 1;
  useEffect(() => {
    const c = ref.current,
      v = stage(c, 320, 256, 2.25);
    if (!v) return;
    const update = instrument(v.scene, false);
    let raf,
      last = performance.now(),
      time = 0;
    function draw(now) {
      time += Math.min(0.1, (now - last) / 1000) * speed.current;
      last = now;
      update(time);
      v.draw();
      if (motion) raf = requestAnimationFrame(draw);
    }
    draw(last);
    c.dataset.model = "ready";
    return () => {
      cancelAnimationFrame(raf);
      v.dispose();
      delete c.dataset.model;
    };
  }, [motion]);
  return (
    <>
      <canvas className="brassOrbit" aria-hidden="true" ref={ref} />
      {entering && (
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
      )}
    </>
  );
}
