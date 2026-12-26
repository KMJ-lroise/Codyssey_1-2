import { arcade } from "../lib/arcade";
import clearSky from "../sky.webp";
import { express } from "../lib/express";

import { train } from "../lib/railway";
import { waterfall } from "../lib/cascade";
import Orrery from "./Orrery";
import { detail } from "../lib/detail";
import { useEffect, useRef, useContext } from "react";
import { Settings } from "../hooks/useSettings";
import { illuminate } from "./NightLight";
import plateUrl from "../plate.webp";
import projector from "../projector.webp";

// Each measured row is [height in the map, left bank, right bank].
// Separate drops at the bridge so its masonry stays still.
const falls = [
  [
    [132, 781, 792],
    [147, 779, 795],
    [178, 779, 796],
    [224, 781, 795],
    [235, 783, 793],
  ],
  [
    [140, 846, 854],
    [158, 845, 858],
    [205, 846, 858],
    [221, 849, 856],
  ],
  [
    [500, 526, 542],
    [511, 528, 553],
    [533, 529, 560],
    [562, 526, 561],
    [575, 534, 550],
    [602, 538, 550],
  ],
  [
    [454, 953, 969],
    [464, 957, 983],
    [493, 957, 985],
    [502, 957, 985],
  ],
  [
    [517, 847, 868],
    [531, 844, 875],
    [570, 843, 880],
    [635, 842, 880],
    [674, 842, 878],
  ],
  [
    [720, 457, 483],
    [730, 461, 496],
    [756, 461, 502],
    [809, 462, 506],
    [861, 463, 507],
    [890, 471, 505],
  ],
  [
    [696, 573, 600],
    [708, 578, 605],
    [757, 577, 610],
    [819, 577, 609],
  ],
  [
    [731, 1060, 1111],
    [748, 1051, 1106],
    [788, 1049, 1104],
    [843, 1048, 1102],
    [914, 1048, 1101],
    [950, 1051, 1098],
  ],
  [
    [771, 1233, 1267],
    [786, 1224, 1261],
    [818, 1220, 1256],
    [902, 1215, 1253],
    [944, 1213, 1252],
  ],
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
// Blend only the sky above the brasswork. Keep the hard mask at the colonnade.
function nightSky(ctx, sky) {
  const layer = document.createElement("canvas");
  layer.width = 360;
  layer.height = 260;
  const c = layer.getContext("2d");
  c.translate(-670, -140);
  c.drawImage(sky, 0, 0);
  c.globalCompositeOperation = "destination-in";
  const mask = new Path2D(
    "M685 219 Q725 188 788 183 Q843 147 913 172 L1000 192 L999 252 L966 269 H707Z",
  );
  c.filter = "blur(10px)";
  c.fill(mask);
  c.filter = "none";
  c.globalCompositeOperation = "source-over";
  c.save();
  c.clip(
    new Path2D(
      "M713 268 L716 235 L735 210 L797 191 Q853 150 911 187 L976 203 L985 266Z",
    ),
  );
  c.drawImage(sky, 0, 0);
  c.restore();
  ctx.drawImage(layer, 670, 140);
}
let cachedNight;
function prepareNight(images) {
  if (!cachedNight)
    cachedNight = (async () => {
      await Promise.all(images.map((img) => img.decode()));
      try {
        if (!window.OffscreenCanvas) throw Error();
        const bitmaps = await Promise.all(
          images.map((img) => createImageBitmap(img)),
        );
        const worker = new Worker(
          new URL("../lib/night.worker.js", import.meta.url),
          { type: "module" },
        );
        try {
          return await new Promise((resolve, reject) => {
            worker.onmessage = (e) => resolve(e.data);
            worker.onerror = reject;
            worker.postMessage(bitmaps, bitmaps);
          });
        } finally {
          worker.terminate();
        }
      } catch {
        return images.map((img) => {
          const c = sheet();
          illuminate(c, img);
          return c;
        });
      }
    })().catch((error) => {
      cachedNight = null;
      throw error;
    });
  return cachedNight;
}
export default function Falls({ trip }) {
  const engine = useRef(null);
  useEffect(() => () => engine.current?.dispose(), []);
  const began = useRef(performance.now());
  const fade = useRef(null);
  const still = useRef(null),
    ref = useRef(null),
    { motion, sky } = useContext(Settings);
  useEffect(() => {
    const el = ref.current,
      base = el.parentElement.querySelector("img");

    const blank = new Image();
    blank.src = clearSky;
    const plate = new Image();
    plate.src = plateUrl;
    let model,
      stop,
      frame,
      dead = false;
    const night = sky === "밤";
    if (!night && window.OffscreenCanvas)
      prepareNight([base, plate, blank]).catch(() => {});
    Promise.all([
      base.decode(),
      plate.decode(),
      night ? prepareNight([base, plate, blank]) : null,
      blank.decode(),
    ])
      .then(([, , dark]) => {
        if (dead) return;
        const ctx = el.getContext("2d"),
          bg = sheet(),
          b = bg.getContext("2d");
        const source = dark ? dark[0] : base;
        plateLayer(dark ? dark[1] : plate);
        if (
          ref.current.parentElement.querySelector(".brassOrbit")?.dataset
            .model === "ready"
        ) {
          if (dark) nightSky(b, dark[2]);
          patch(
            b,
            dark ? dark[2] : blank,
            dark
              ? "M715 240 H985 L986 279 L962 289 L955 306 L920 308 L913 329 L910 386 H773 V322 L738 305 L714 301Z"
              : "M705 206 L770 193 Q840 143 925 185 L991 199 L986 279 L962 289 L955 306 L920 308 L913 329 L910 386 H773 V322 L738 305 L714 301Z",
          );
          arcade(b, dark ? dark[2] : blank);
          // Reverse the two east bays, keeping the foreground prisms and pool intact.
          b.save();
          b.clip(
            new Path2D(
              "M959 316 L962 292 L966 286 L966 264 H1002 L1002 297 L1009 305 V318 L1004 335 V383 L1007 392 H982 V389 H964 L965 381 V336 Z",
            ),
          );
          b.translate(1968, 0);
          b.scale(-1, 1);
          b.drawImage(b.canvas, 958, 264, 52, 130, 958, 264, 52, 130);
          b.restore();
          // Continue the cornice over the joint with the shorter rear bay.
          b.save();
          b.lineCap = "round";
          for (const [dy, width, color] of [
            [4, 5, night ? "#142340" : "#786353"],
            [1, 2, "#bc8147"],
            [0, 0.8, "#ffdf98"],
          ]) {
            b.strokeStyle = color;
            b.lineWidth = width;
            b.beginPath();
            b.moveTo(951, 315 + dy);
            b.quadraticCurveTo(957, 313 + dy, 964, 311 + dy);
            b.stroke();
          }
          b.restore();
          for (const [x, y] of [
            [810, 315],
            [841, 316],
            [872, 315],
            [779, 312],
            [904, 312],
            [698, 280],
            [711, 296],
            [747, 307],
            [993, 278],
            [970, 292],
            [935, 311],
          ]) {
            const glow = b.createRadialGradient(x, y, 0, x, y, 14);
            glow.addColorStop(0, "#fffad6");
            glow.addColorStop(0.21, "#ffbd51ba");
            glow.addColorStop(1, "#ffa03900");
            b.fillStyle = glow;
            b.fillRect(x - 14, y - 14, 28, 28);
            if (x === 935) {
              b.fillStyle = "#fffce3";
              b.beginPath();
              b.ellipse(x, y, 1.6, 2.2, 0, 0, Math.PI * 2);
              b.fill();
            }
          }
        }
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
        const start = began.current;
        const ratio =
          window.devicePixelRatio > 1 && navigator.deviceMemory >= 4 ? 1.5 : 1;
        el.width = 1536 * ratio;
        el.height = 1024 * ratio;
        ctx.scale(ratio, ratio);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        const fixed = still.current;
        if (motion && el.dataset.ready) {
          const veil = fade.current;
          veil.getContext("2d").drawImage(fixed, 0, 0, 1536, 1024);
          veil.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 1850,
            easing: "ease-in-out",
          });
        }
        // Fill the two pendant positions with cloud cover from the same sky.
        for (const [x, y, r, h, dx, dy] of [
          [41, 924, 24, 59, 72, 37],
          [1490, 822, 27, 64, -114, 60],
        ]) {
          const fog = document.createElement("canvas");
          fog.width = r * 2;
          fog.height = h * 2;
          const f = fog.getContext("2d");
          f.drawImage(
            source,
            x - r + dx,
            y - h + dy,
            r * 2,
            h * 2,
            0,
            0,
            r * 2,
            h * 2,
          );
          f.globalCompositeOperation = "destination-in";
          f.filter = "blur(2px)";
          f.beginPath();
          f.ellipse(r, h, r, h, 0, 0, Math.PI * 2);
          f.fill();
          b.drawImage(fog, x - r, y - h);
        }
        fixed.width = 1536;
        fixed.height = 1024;
        fixed.getContext("2d").drawImage(bg, 0, 0);
        ctx.clearRect(0, 0, 1536, 1024);
        stop = detail(bg, fixed);
        el.dataset.ready = "yes";
        if (!motion) return;

        const flow = waterfall(bg, falls);
        model = engine.current ??= express();
        function render(now) {
          if (dead) return;
          frame = requestAnimationFrame(render);
          if (document.hidden) return;
          ctx.clearRect(0, 0, 1536, 1024);
          flow(ctx, now);
          train(ctx, Math.max(0, now - start), model);
        }
        render(performance.now());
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
        className="atmos still fadeSky"
        width="1536"
        height="1024"
        ref={fade}
        aria-hidden="true"
      />
      <canvas
        className="atmos living"
        ref={ref}
        aria-hidden="true"
        width="1536"
        height="1024"
      />
      <Orrery motion={motion} entering={trip === 1} />
      <div className="sunwash" />
      <div
        className="projector"
        style={{ backgroundImage: "url(" + projector + ")" }}
      >
        <i />
        <i />
      </div>
    </>
  );
}
