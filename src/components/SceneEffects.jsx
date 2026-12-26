import Ocean from "./Ocean";
import { useEffect, useRef, useState } from "react";
import { useMedia } from "./Fields";
import plate from "../portfolio.webp";
import { optics } from "../lib/optics";
function Slide({ path, active }) {
  const url = useMedia(path);
  return url ? (
    <img alt="" src={url} draggable={false} className={active ? "lit" : ""} />
  ) : null;
}
export function Screen({ covers, motion }) {
  const [step, next] = useState(0);
  useEffect(() => {
    if (!motion || covers.length < 2) return;
    const timer = setInterval(() => next((s) => s + 1), 5800);
    return () => clearInterval(timer);
  }, [motion, covers.length]);
  return (
    <>
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: "absolute" }}
      >
        <filter
          id="screenWave"
          primitiveUnits="objectBoundingBox"
          x="-60%"
          width="180%"
          y="-10%"
          height="120%"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".012 .035"
            numOctaves="2"
            stitchTiles="stitch"
            x="0%"
            y="0%"
            width="50%"
            height="100%"
            result="tile"
          />
          <feTile
            in="tile"
            x="-60%"
            width="180%"
            y="0%"
            height="100%"
            result="current"
          />
          <feOffset in="current" result="noise">
            {motion && (
              <animate
                attributeName="dx"
                values="0;0.5"
                dur="6s"
                repeatCount="indefinite"
              />
            )}
          </feOffset>
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale=".072"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
      <div className="surfaceLight" />
      <div className="seaScreen" aria-hidden="true">
        {covers.map(
          (c, i) =>
            [
              step % covers.length,
              (step + 1) % covers.length,
              (step + covers.length - 1) % covers.length,
            ].includes(i) && (
              <Slide key={c + i} path={c} active={i === step % covers.length} />
            ),
        )}
      </div>
      <div className="projectedLight" />
      <Ocean motion={motion} />
    </>
  );
}
// The coordinates match the six bevels. Move the glass and the inset in the same frame.
const borders = [
  [
    [402, 227],
    [673, 286],
    [739, 337],
    [580, 409],
    [512, 373],
  ],
  [
    [838, 329],
    [895, 291],
    [1115, 224],
    [1143, 246],
    [1078, 368],
    [945, 402],
  ],
  [
    [291, 347],
    [363, 355],
    [549, 407],
    [628, 463],
    [404, 544],
  ],
  [
    [904, 451],
    [952, 418],
    [1223, 348],
    [1228, 364],
    [1142, 496],
    [1084, 560],
  ],
  [
    [478, 536],
    [715, 465],
    [621, 656],
  ],
  [
    [732, 587],
    [781, 503],
    [826, 490],
    [1000, 546],
    [850, 660],
  ],
];
export function Observatory({ motion }) {
  const ref = useRef();
  useEffect(() => {
    const c = ref.current,
      img = new Image();
    let dead = false,
      frame,
      dispose;
    img.src = plate;
    img
      .decode()
      .then(() => {
        if (dead) return;
        const mask = document.createElement("canvas");
        mask.width = 1586;
        mask.height = 992;
        const ctx = mask.getContext("2d");
        ctx.fillStyle = "rgb(128,128,0)";
        ctx.fillRect(0, 0, 1586, 992);
        ctx.lineJoin = "round";
        ctx.filter = "blur(4px)";
        borders.forEach((points, i) => {
          ctx.beginPath();
          points.forEach(([x, y]) => ctx.lineTo(x, y));
          ctx.closePath();
          const color =
            "rgb(" +
            Math.round(128 + 127 * Math.cos(i * 1.49)) +
            "," +
            Math.round(128 + 127 * Math.sin(i * 1.49)) +
            ",0)";
          ctx.fillStyle = ctx.strokeStyle = color;
          ctx.lineWidth = 13;
          ctx.fill();
          ctx.stroke();
        });
        const room = c.closest(".interior"),
          start = performance.now();
        dispose = optics(c, img, motion, mask);
        function sync(now) {
          const t = (now - start) * 0.00072;
          room
            .querySelectorAll(".facets g[data-slot]")
            .forEach((node) =>
              node.setAttribute(
                "transform",
                "translate(0 " +
                  (motion
                    ? 5.2 * Math.sin(t + Number(node.dataset.slot) * 1.49)
                    : 0) +
                  ")",
              ),
            );
          if (motion) frame = requestAnimationFrame(sync);
        }
        sync(start);
      })
      .catch(() => {});
    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      dispose?.();
    };
  }, [motion]);
  return (
    <>
      <canvas ref={ref} width="1586" height="992" className="crystalDrift" />

      <div className="skySilk">
        <i />
        <i />
      </div>
      <div className="pillars" />
      {[
        [9, 49],
        [4.2, 51],
        [17.9, 46],
        [19.1, 57],
        [11.6, 54],
        [14, 72],
        [18.7, 87],
        [9, 79],
        [4, 76],
        [83, 85],
        [86, 74],
        [91, 81],
        [96, 71],
        [18.6, 43],
        [14, 54],
        [22, 56],
        [80, 47],
        [86.5, 40],
        [91, 51],
        [84, 58],
      ].map(([x, y], i) => (
        <i
          key={x + "-" + y}
          className="gemSpark"
          style={{
            left: x + "%",
            top: y + "%",
            animationDuration: 3.4 + i * 0.41 + "s",
            animationDelay: -i * 1.24 + "s",
          }}
        />
      ))}
    </>
  );
}
