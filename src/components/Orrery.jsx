import { useEffect, useRef, useState } from "react";
import {
  group,
  stage,
  paint,
  T,
  ball,
  hoop,
  aura,
  mesh,
  batch,
  tau,
} from "../lib/stage";
// Wrap an engraved scale around both faces of a rotating metal band.
function scaleMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 4096;
  canvas.height = 96;
  const c = canvas.getContext("2d"),
    g = c.createLinearGradient(0, 0, 0, 96);
  [
    "#451c0e",
    "#fff1aa",
    "#905623",
    "#35152a",
    "#703911",
    "#ffdf88",
    "#481c12",
  ].forEach((color, i) => g.addColorStop(i / 6, color));
  c.fillStyle = g;
  c.fillRect(0, 0, 4096, 96);
  c.fillStyle = "#ffdb84";
  c.textAlign = "center";
  c.font = "bold 36px serif";
  for (let i = 0; i < 256; i++) {
    const x = i * 16;
    c.fillRect(x, 17, 3, i % 4 ? 8 : 16);
    c.fillRect(x, 70, 3, 9);
    if (i % 16 === 0) c.fillText(["✦", "☾", "✧", "☉"][(i / 16) % 4], x + 8, 62);
    if (i % 16 === 8) c.fillText(String((i / 8) * 10) + "°", x, 62);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshPhongMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.16,
    specularMap: map,
    side: T.DoubleSide,
    emissiveMap: map,
    emissive: 0x684429,
  });
}
export function construct(scene, inside = false) {
  const gold = paint(0x7a390f, 34, 0xffda84),
    bright = paint(0xd99b42, 55, 0xfff4cb),
    scale = scaleMaterial();
  if (!inside) {
    const atlas = new T.TextureLoader().load(map);
    atlas.colorSpace = T.SRGBColorSpace;
    const sphere = ball(
      scene,
      new T.MeshBasicMaterial({ map: atlas }),
      0,
      0,
      0,
      35,
    );
    const { position, uv } = sphere.geometry.attributes;
    for (let i = 0; i < position.count; i++)
      uv.setXY(
        i,
        (850 + position.getX(i)) / 1536,
        1 - (265 - position.getY(i)) / 1024,
      );
    for (let i = 0; i < 3; i++)
      hoop(scene, bright, 35.6, 0.32).rotation.set(0.7, i * 0.78, i);
    aura(scene, 0, 0, -36, 120, 0xffab36, 0.36);
  } else {
    // The original glass sphere masks the far half of the rotating rings.
    ball(
      scene,
      new T.MeshBasicMaterial({ colorWrite: false }),
      0,
      0,
      0,
      45,
    ).renderOrder = -1;
  }
  const axes = inside
    ? [
        [134, 1.42, 0.19, 0.55],
        [98, 0.92, 1.24, -0.64],
      ]
    : [
        [130, 1.32, 0.19, 0.54],
        [93, 0.73, 0.89, -0.72],
        [86, 0.88, 1.34, 0.69],
        [112, 1.35, -0.33, -0.5],
      ];
  return axes.map(([r, tilt, angle, speed], i) => {
    const axis = group(scene),
      band = group(axis),
      w = inside ? 3.3 : i ? 4.8 : 7.5;
    for (const sign of [-1, 1]) {
      const face = new T.CylinderGeometry(
        r + sign * 0.86,
        r + sign * 0.86,
        w,
        160,
        1,
        true,
      );
      mesh(band, face, scale).rotation.x = Math.PI / 2;
      hoop(band, bright, r, 0.88, 0, 0, (sign * w) / 2, 160);
      hoop(band, gold, r - 0.95, 0.43, 0, 0, (sign * w) / 2, 160);
    }
    for (let j = 0; j < 24; j++) {
      const a = (tau * j) / 24,
        x = r * Math.cos(a),
        y = r * Math.sin(a);
      ball(band, bright, x, y, w / 2, j % 6 ? 0.85 : 2.65);
      if (!(j % 6)) hoop(band, gold, 3, 0.64, x, y, w / 2);
    }
    const planet = group(band, r, 0, 0);
    planet.rotation.z = 0.46;
    ball(planet, gold, 0, 0, 0, 6.2);
    hoop(planet, bright, 8, 0.58).rotation.x = 1.34;
    hoop(planet, bright, 6.2, 0.36).rotation.x = 1.34;
    batch(band);
    return (t) => {
      axis.rotation.y = 0.54 * Math.sin(speed * t);
      band.rotation.set(
        tilt + 0.23 * Math.sin(t * speed),
        0,
        angle + 0.23 * t * speed,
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
