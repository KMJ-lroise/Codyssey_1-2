import { express } from "../lib/express";
import skyUrl from "../sky.webp";
import { train } from "../lib/railway";
import { waterfall } from "../lib/cascade";
import Orrery from "./Orrery";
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
  const backdrop = useRef(null),
    still = useRef(null),
    ref = useRef(null),
    { motion, sky } = useContext(Settings);
  useEffect(() => {
    const el = ref.current,
      base = el.parentElement.querySelector("img");
    const skyImage = new Image();
    skyImage.src = skyUrl;
    const plate = new Image();
    plate.src = plateUrl;
    let model,
      stop,
      frame,
      dead = false;
    const night = sky === "밤";
    if (!night && window.OffscreenCanvas)
      prepareNight([base, plate, skyImage]).catch(() => {});
    Promise.all([
      base.decode(),
      plate.decode(),
      night ? prepareNight([base, plate, skyImage]) : null,
    ])
      .then(([, , dark]) => {
        if (dead) return;
        const ctx = el.getContext("2d"),
          bg = sheet(),
          b = bg.getContext("2d");
        const source = dark ? dark[0] : base;
        plateLayer(dark ? dark[1] : plate);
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
        skyImage
          .decode()
          .then(() => {
            if (dead) return;
            const skyLayer = backdrop.current.getContext("2d");
            skyLayer.clearRect(0, 0, 1536, 1024);
            skyLayer.save();
            skyLayer.fillStyle = "white";
            skyLayer.filter = "blur(6px)";
            skyLayer.fill(
              new Path2D(
                "M699 301 L721 201 L787 198 Q872 110 935 194 L982 198 L994 287 L946 320 L925 313 Q858 399 765 323 L710 312Z",
              ),
            );
            skyLayer.filter = "none";
            skyLayer.globalCompositeOperation = "source-in";
            skyLayer.drawImage(dark ? dark[2] : skyImage, 0, 0);
            skyLayer.restore();
          })
          .catch(() => {});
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
            duration: 1150,
            easing: "ease-in-out",
          });
        }
        fixed.width = 1536;
        fixed.height = 1024;
        fixed.getContext("2d").drawImage(bg, 0, 0);
        ctx.clearRect(0, 0, 1536, 1024);
        stop = detail(bg, fixed);
        el.dataset.ready = "yes";
        if (!motion) return;

        const flow = waterfall(source, falls);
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
      <canvas
        ref={backdrop}
        className="atmos ringBackdrop"
        width="1536"
        height="1024"
        aria-hidden="true"
      />
      {trip === 1 && <Orrery />}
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
