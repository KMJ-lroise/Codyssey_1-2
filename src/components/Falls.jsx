import { detail } from "../lib/detail";
import { useEffect, useRef, useContext } from "react";
import { Settings } from "../hooks/useSettings";
import { illuminate } from "./NightLight";
import plateUrl from "../plate.webp";
import projector from "../projector.webp";

// Each curve describes the lip, vertical drop, width and bend of a painted cascade.
const falls = [
  [787, 134, 56, 9, -2],
  [852, 143, 32, 6, 2],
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

// Foreground rail centreline in the same coordinates as plate.webp.
const track = [
  [25, 756],
  [48, 789],
  [100, 832],
  [150, 863],
  [200, 891],
  [250, 914],
  [300, 934],
  [350, 952],
  [400, 970],
  [500, 1001],
  [600, 1031],
  [720, 1063],
  [950, 1126],
  [1230, 1200],
];
function railY(x) {
  const i = track.findIndex(([at]) => at >= x);
  const [x0, y0] = track[i - 1],
    [x1, y1] = track[i];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}
const slope = (x) => Math.atan((railY(x + 14) - railY(x - 14)) / 28);
function railway(ctx, source, t) {
  const phase = (t / 18900 + 0.074) % 1;
  const dx = phase * 860 - 63;
  ctx.save();
  ctx.globalAlpha = Math.min(1, phase * 13, (1 - phase) * 12);
  for (const [x, y, path] of cars) {
    const pos = x + dx;
    ctx.save();
    ctx.translate(pos, railY(pos));
    ctx.rotate(slope(pos) - slope(x));
    ctx.translate(-x, -y);
    ctx.clip(path);
    ctx.drawImage(source, 74, 752, 288, 196, 74, 752, 288, 196);
    if (x === 276) {
      // Smoke lives in locomotive coordinates and stops at the viewport edge.
      ctx.globalAlpha *= Math.max(0, Math.min(1, (1024 - railY(pos)) / 55));
      if (ctx.globalAlpha > 0) {
        // Store the train transform before removing the silhouette clip.
        const transform = ctx.getTransform(),
          opacity = ctx.globalAlpha;
        ctx.restore();
        ctx.save();
        ctx.setTransform(transform);
        ctx.globalAlpha = opacity;
        for (let i = 0; i < 15; i++) {
          const age = (t / 1830 + i / 15) % 1,
            r = 5 + age * 30;
          const px = 295 - age * 143,
            py = 818 - age * 72 + Math.sin(i * 7) * 8 * age;
          const g = ctx.createRadialGradient(px, py, 0, px, py, r);
          g.addColorStop(0, "rgba(250,244,255," + 0.56 * (1 - age) + ")");
          g.addColorStop(1, "rgba(245,240,255,0)");
          ctx.fillStyle = g;
          ctx.fillRect(px - r, py - r, r * 2, r * 2);
        }
      }
    }
    ctx.restore();
  }
  ctx.restore();
}
function flow(ctx, src, t) {
  for (const [x, y, h, w, bend] of falls) {
    const phase = (t / (920 + h * 2) + x * 0.07) % 1;
    for (let j = 0; j < h; j += 5) {
      const v = j / h,
        height = Math.min(5, h - j);
      const left = Math.round(x + bend * (1 - Math.exp(-6 * v)) - w / 2);
      const travel = Math.min(j * 0.75, 15 * (1 + v), h - j - height);
      const strength = Math.sin(Math.PI * v) * 0.92;
      for (let k = 0; k < 2; k++) {
        const progress = (phase + k * 0.5) % 1;
        ctx.globalAlpha = strength * Math.sin(progress * Math.PI) ** 2;
        ctx.drawImage(
          src,
          left,
          y + j + (0.5 - progress) * travel,
          w,
          height,
          left,
          y + j,
          w,
          height,
        );
      }
    }
  }
  ctx.globalAlpha = 1;
}
export default function Falls({ trip }) {
  const activeTrip = useRef(null),
    epoch = useRef(0);
  useEffect(() => {
    activeTrip.current = trip;
    epoch.current = performance.now();
  }, [trip]);
  const still = useRef(null),
    ref = useRef(null),
    { motion, sky } = useContext(Settings);
  useEffect(() => {
    const el = ref.current,
      base = el.parentElement.querySelector("img");
    const plate = new Image();
    plate.src = plateUrl;
    let stop,
      frame,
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
              "M0 717 Q150 708 280 711 L365 818 Q470 922 760 989 L760 1024 H0 Z",
            );
        }
        const start = performance.now();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        const fixed = still.current;
        fixed.width = 1536;
        fixed.height = 1024;
        fixed.getContext("2d").drawImage(bg, 0, 0);
        ctx.clearRect(0, 0, 1536, 1024);
        stop = detail(bg, fixed);
        el.dataset.ready = "yes";
        if (!motion) return;

        function render(now) {
          if (dead) return;
          frame = requestAnimationFrame(render);
          if (document.hidden) return;
          // Restore just the active rectangles rather than redrawing the whole sky.
          ctx.clearRect(0, 625, 1200, 399);
          for (const [x, y, h, w, bend] of falls) {
            if (x < 1170 && y > 625) continue;
            const l = x - w - 16;
            ctx.clearRect(l, y, w * 2 + 32, h);
          }
          {
            flow(ctx, source, now);
            railway(ctx, source, now - start);
          }
          if (activeTrip.current === 1) {
            ctx.clearRect(776, 191, 148, 148);
            const angle = (now - epoch.current) / 1050;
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
      stop?.();
      cancelAnimationFrame(frame);
    };
  }, [motion, sky === "밤"]);
  return (
    <>
      <canvas ref={still} className="atmos still" aria-hidden="true" />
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
