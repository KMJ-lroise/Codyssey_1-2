import { useEffect, useRef, useState } from "react";
import {
  group,
  stage,
  paint,
  light,
  ball,
  hoop,
  aura,
  box,
  batch,
  tau,
} from "../lib/stage";
export function construct(scene) {
  const gold = paint(0xae641f, 28, 0xffdc96),
    bright = paint(0xffd276, 42, 0xfff6c2);
  const core = paint(0xea8d28, 22, 0xffed90);
  core.emissive.setHex(0x9b4410);
  ball(scene, core, 0, 0, 0, 35);
  aura(scene, 0, 0, 36, 142, 0xffbc48, 0.61);
  const spark = light(0xfff5b4);
  for (let i = 0; i < 52; i++) {
    const y = 34 * (1 - (2 * i) / 52),
      r = Math.sqrt(1225 - y * y);
    ball(
      scene,
      spark,
      r * Math.cos(i * 2.4),
      y,
      Math.abs(r * Math.sin(i * 2.4)),
      0.45 + (i % 4) * 0.27,
    );
  }
  for (let i = 0; i < 4; i++)
    hoop(scene, bright, 35.3, 0.35).rotation.set(0.8, i * 0.63, i);
  return [
    [130, 1.32, 0.19, 0.8],
    [93, 0.73, 0.89, -1.36],
    [86, 0.88, 1.34, 1.16],
    [112, 1.35, -0.33, -0.71],
  ].map(([r, tilt, angle, speed], i) => {
    const axis = group(scene),
      band = group(axis);
    band.rotation.order = "ZXY";
    hoop(band, gold, r, i ? 2.2 : 3.4);
    for (const s of [-1, 1]) hoop(band, bright, r + s * (i ? 2 : 3), 0.63);
    for (let j = 0; j < 64; j++) {
      const a = (tau * j) / 64;
      box(
        band,
        bright,
        r * Math.cos(a),
        r * Math.sin(a),
        i ? 2 : 3,
        j % 4 ? 1.5 : 4,
        0.82,
        1,
      ).rotation.z = a;
    }
    for (const side of [-1, 1]) {
      hoop(band, bright, r, 0.42, 0, 0, side * (i ? 2.2 : 3.4));
      for (let j = 0; j < 12; j++) {
        const a = (j * tau) / 12,
          x = r * Math.cos(a),
          y = r * Math.sin(a);
        box(band, gold, x, y, side * (i ? 2 : 3), 4, 4, 1).rotation.z =
          a + tau / 8;
        ball(band, bright, x, y, side * (i ? 2.8 : 3.8), 1.22);
      }
    }
    hoop(band, bright, 7.5, 0.72, r, 0, 0).rotation.x = 1.1;
    ball(band, bright, r, 0, 0, 6);
    ball(band, gold, -r, 0, 0, 4);
    batch(band);
    return (t) => {
      axis.rotation.y = speed * t;
      band.rotation.set(
        tilt + 0.32 * Math.sin(t * speed),
        0,
        angle + 0.27 * t * speed,
        "ZXY",
      );
      band.rotateZ(t * speed);
    };
  });
}
import map from "../islands.png";
export default function Orrery() {
  const ref = useRef();
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    const view = stage(ref.current, 300, 300, 2.25);
    if (!view) {
      setFallback(true);
      return;
    }
    const rings = construct(view.scene),
      start = performance.now();
    let frame;
    function draw(now) {
      rings.forEach((turn) => turn((now - start) / 1000));
      view.draw();
      frame = requestAnimationFrame(draw);
    }
    draw(start);
    return () => {
      cancelAnimationFrame(frame);
      view.dispose();
    };
  }, []);
  return (
    <>
      <canvas className="brassOrbit" aria-hidden="true" ref={ref} />
      <svg aria-hidden="true" className="instrument" viewBox="0 0 1536 1024">
        <defs>
          <clipPath id="fixedStar">
            <circle cx="850" cy="265" r="35" />
          </clipPath>
          <linearGradient id="metal">
            <stop stopColor="#774117" />
            <stop offset=".25" stopColor="#ffde8f" />
            <stop offset=".46" stopColor="#aa6a26" />
            <stop offset=".78" stopColor="#fff2c7" />
            <stop offset="1" stopColor="#70421c" />
          </linearGradient>
          <radialGradient id="lightStar">
            <stop stopColor="#fffde6" />
            <stop offset=".28" stopColor="#ffe58c" stopOpacity=".65" />
            <stop offset="1" stopColor="#ffc65a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d="M845 350 L855 350 859 369 841 369 Z" fill="url(#metal)" />
        <ellipse cx="850" cy="354" rx="11" ry="4" fill="url(#metal)" />
        {fallback && (
          <>
            <g transform="translate(850,265)">
              {[
                [130, 32, -11, 52],
                [93, 69, -51, -108],
                [90, 56, -77, 162],
                [112, 25, 19, -96],
              ].map(([rx, ry, start, turn], i) => (
                <g key={i}>
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from={start}
                    to={start + turn}
                    dur="3s"
                    fill="freeze"
                  />
                  <ellipse
                    rx={rx}
                    ry={ry}
                    fill="none"
                    stroke="#4b2618"
                    strokeWidth={i === 0 ? 8 : 5}
                  />
                  <ellipse
                    rx={rx}
                    ry={ry}
                    fill="none"
                    stroke="url(#metal)"
                    strokeWidth={i === 0 ? 6 : 3.5}
                  />
                  <ellipse
                    rx={rx - 1}
                    ry={ry - 1}
                    fill="none"
                    stroke="#ffeab1"
                    strokeWidth=".6"
                    strokeDasharray="1 4"
                  />
                  <circle cx={rx} r="6" fill="url(#metal)" stroke="#7c470f" />
                </g>
              ))}
            </g>
            <image
              href={map}
              width="1536"
              height="1024"
              clipPath="url(#fixedStar)"
            />
          </>
        )}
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
