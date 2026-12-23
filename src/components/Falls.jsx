import { useEffect, useRef, useContext } from "react";
import { Settings } from "../hooks/useSettings";
import { illuminate } from "./NightLight";
import plateUrl from "../plate.webp";
import projector from "../projector.webp";

// Each curve describes the lip, vertical drop, width and bend of a painted cascade.
const falls = [
  [788, 133, 52, 12, -4],
  [863, 144, 31, 6, -2],
  [530, 510, 46, 13, 8],
  [549, 511, 42, 9, 6],
  [472, 730, 114, 24, 7],
  [493, 732, 106, 10, 9],
  [590, 698, 92, 16, 7],
  [853, 529, 89, 25, 2],
  [1076, 736, 163, 36, -12],
  [1105, 741, 141, 10, -9],
  [1241, 776, 105, 22, -13],
  [1260, 772, 85, 10, -10],
];
function sheet() {
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 1024;
  return c;
}
function patch(ctx, plate, path) {
  ctx.save();
  ctx.clip(new Path2D(path));
  ctx.drawImage(plate, 0, 0);
  ctx.restore();
}
const cars = [
  [
    111,
    841,
    "M81 816 L81 772 Q83 764 98 763 L103 757 139 776 169 788 143 806 141 865Z",
  ],
  [
    179,
    879,
    "M129 852 L130 799 Q131 788 155 787 L210 806 231 815 Q261 816 257 838 L230 904 209 902Z",
  ],
  [
    276,
    925,
    "M210 898 L211 837 Q212 817 238 817 L255 824 255 837 261 838 265 824 277 825 279 846 286 846 286 827 282 826 282 819 309 819 308 829 305 832 306 848 315 838 321 839 324 856 Q345 861 329 895 L343 896 353 936 Q323 945 296 941Z",
  ],
].map(([x, y, d]) => [x, y, new Path2D(d)]);
function railway(ctx, source, t) {
  const phase = (t / 16500 + 0.1) % 1;
  const dx = phase * 670 - 66;
  ctx.save();
  ctx.globalAlpha = Math.min(1, phase * 10);
  for (const [x, y, path] of cars) {
    const slope = x < 150 ? 0.62 : x < 210 ? 0.55 : 0.45;
    const dy = (dx * slope) / (1 + dx * 0.0012);
    ctx.save();
    ctx.translate(x + dx, y + dy);
    ctx.rotate(Math.atan(slope / (1 + dx * 0.0012) ** 2) - Math.atan(slope));
    ctx.translate(-x, -y);
    ctx.clip(path);
    ctx.drawImage(source, 0, 0);
    ctx.restore();
  }
  const chimney = 284 + dx;
  for (let i = 0; i < 26; i++) {
    const age = (t / 2250 + i / 26) % 1;
    const r = 6 + age * 34;
    const x = chimney - age * 155,
      y =
        819 +
        (dx * 0.45) / (1 + dx * 0.0012) -
        age * 69 +
        Math.sin(i * 7) * 8 * age;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(250,244,255," + 0.56 * (1 - age) + ")");
    g.addColorStop(1, "rgba(245,240,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}
function flow(ctx, src, t) {
  for (const [x, y, h, w, bend] of falls) {
    for (let j = 1; j < h; j += 2) {
      const v = j / h;
      const left = x + bend * (1 - Math.exp(-6 * v)) - w / 2;
      const fade = Math.sin(Math.PI * v) ** 0.5;
      for (let k = 0; k < 2; k++) {
        const phase = (t / (840 + 2 * h) + k * 0.5 + x * 0.07) % 1;
        const sy = y + j + (phase - 0.5) * -Math.min(j * 0.85, 18) * (1 + v);
        ctx.globalAlpha = fade * Math.sin(phase * Math.PI) ** 2 * 0.94;
        ctx.drawImage(
          src,
          left,
          sy,
          w,
          2,
          left + Math.sin(j * 0.13 - t * 0.006 + x) * 0.75,
          y + j,
          w,
          2,
        );
      }
    }
  }
  ctx.globalAlpha = 1;
}
export default function Falls({ trip }) {
  const ref = useRef(null),
    { motion, sky } = useContext(Settings);
  useEffect(() => {
    const el = ref.current,
      base = el.parentElement.querySelector("img"),
      night = el.parentElement.querySelector(".night-light");
    const plate = new Image();
    plate.src = plateUrl;
    let frame,
      dead = false;
    Promise.all([base.decode(), plate.decode()])
      .then(() => {
        if (dead) return;
        const ctx = el.getContext("2d"),
          bg = sheet(),
          b = bg.getContext("2d");
        let source = base;
        if (sky === "밤") {
          source = sheet();
          illuminate(source, base);
          const dark = sheet();
          illuminate(dark, plate);
          plateLayer(dark);
        } else plateLayer(plate);
        function plateLayer(clean) {
          b.drawImage(source, 0, 0);
          patch(
            b,
            clean,
            "M1352 437L1367 426 1365 381 1408 356 1448 389 1444 502 1370 504 1371 463 1350 459Z",
          );
          if (motion)
            patch(
              b,
              clean,
              "M62 742L125 712 247 717 339 831 364 950 296 946 175 893 76 818Z",
            );
        }
        let start = performance.now(),
          last = 0;
        function render(now) {
          if (dead) return;
          if (motion) frame = requestAnimationFrame(render);
          if (motion && now - last < 40) return;
          last = now;
          ctx.drawImage(bg, 0, 0);
          if (motion) {
            flow(ctx, source, now);
            railway(ctx, source, now - start);
          }
          if (trip === 1) {
            const angle = (now - start) / 1050;
            ctx.save();
            ctx.translate(850, 265);
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.arc(0, 0, 72, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(source, -850, -265);
            ctx.restore();
          }
        }
        render(start);
      })
      .catch(() => {});
    return () => {
      dead = true;
      cancelAnimationFrame(frame);
    };
  }, [motion, sky, trip]);
  return (
    <>
      <canvas
        className="atmos living"
        ref={ref}
        aria-hidden="true"
        width="1536"
        height="1024"
      />
      <div
        className="projector"
        style={{ backgroundImage: "url(" + projector + ")" }}
      />
    </>
  );
}
