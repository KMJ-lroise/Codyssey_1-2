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
          patch(
            b,
            dark ? dark[2] : blank,
            "M705 206 L770 193 Q840 143 925 185 L991 199 L986 279 L965 282 L965 298 L935 309 L922 338 L888 353 L865 360 L830 359 L798 345 L770 319 L750 309 L714 303 L704 295Z",
          );
        }
        // Restore the back colonnade along its parapet, clear of the moving rings.
        if (
          ref.current.parentElement.querySelector(".brassOrbit")?.dataset
            .model === "ready"
        ) {
          patch(
            b,
            source,
            "M675 267 H716 V304 L753 313 L772 322 L800 345 L814 356 V389 H675Z M887 357 L923 338 L943 309 L963 299 V264 H1015 V390 H887Z",
          );
          // Restore the continuous rear wall and use one capital per column.
          patch(
            b,
            dark ? dark[2] : blank,
            "M754 313 H935 V333 H898 V380 H799 V336 H754Z",
          );
          b.drawImage(
            dark ? dark[2] : blank,
            803,
            338,
            88,
            43,
            793,
            334,
            130,
            47,
          );
          const shafts = [779, 813, 881, 915];
          for (const x of shafts) {
            b.drawImage(
              dark ? dark[2] : blank,
              898,
              335,
              12,
              54,
              x - 7,
              332,
              14,
              56,
            );
            b.drawImage(
              dark ? dark[2] : blank,
              896,
              318,
              16,
              20,
              x - 8,
              313,
              16,
              21,
            );
            b.drawImage(source, 896, 299, 16, 20, x - 8, 298, 16, 20);
          }
          for (const x of [779, 813, 847, 881]) {
            b.drawImage(
              dark ? dark[2] : blank,
              905,
              322,
              29,
              18,
              x,
              311,
              34,
              19,
            );
          }
          for (const [x, y] of [
            [779, 305],
            [813, 305],
            [881, 305],
            [915, 305],
            [698, 280],
            [711, 296],
            [747, 307],
            [975, 279],
            [998, 296],
            [955, 307],
          ]) {
            const glow = b.createRadialGradient(x, y, 0, x, y, 14);
            glow.addColorStop(0, "#fffad6");
            glow.addColorStop(0.21, "#ffbd51ba");
            glow.addColorStop(1, "#ffa03900");
            b.fillStyle = glow;
            b.fillRect(x - 14, y - 14, 28, 28);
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
