import { useEffect, useRef, useState } from "react";
import { useMedia } from "./Fields";
import plate from "../portfolio.webp";
import { stage } from "../lib/stage";
import { construct } from "./Orrery";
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
      <div className="oceanGlow" />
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
function Lake({ motion }) {
  const canvas = useRef();
  useEffect(() => {
    const c = canvas.current,
      ctx = c.getContext("2d");
    const img = new Image();
    img.src = plate;
    let raf,
      dead = false;
    function tick(now) {
      if (dead) return;
      const t = motion ? now * 0.001 : 0;
      // Sample the original surface in narrow strips to preserve the reflected crystal edges.
      for (let y = 0; y < 276; y += 2) {
        const k = y / 276,
          wave =
            k *
            k *
            (Math.sin(0.45 * y - 2 * t) +
              0.52 * Math.sin(0.19 * y + 1.4 * t) +
              0.32 * Math.sin(0.8 * y + 2.1 * t));
        ctx.drawImage(
          img,
          6 + 3 * wave,
          716 + y + wave,
          1574,
          2,
          0,
          y,
          1586,
          2,
        );
      }
      if (motion) raf = requestAnimationFrame(tick);
    }
    img
      .decode()
      .then(() => !dead && tick(performance.now()))
      .catch(() => {});
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
    };
  }, [motion]);
  return <canvas className="lake" width="1586" height="276" ref={canvas} />;
}
function Clockwork({ motion }) {
  const ref = useRef();
  useEffect(() => {
    const view = stage(ref.current, 300, 300, 1.5);
    if (!view) return;
    const rings = construct(view.scene, true);
    let frame;
    function draw(now) {
      rings.forEach((fn) => fn(motion ? now * 0.000125 : 0));
      view.draw();
      if (motion) frame = requestAnimationFrame(draw);
    }
    draw(performance.now());
    return () => {
      cancelAnimationFrame(frame);
      view.dispose();
    };
  }, [motion]);
  return <canvas className="zenith" ref={ref} />;
}
export function Observatory({ motion }) {
  const ref = useRef();
  useEffect(() => {
    const c = ref.current,
      ctx = c.getContext("2d"),
      img = new Image();
    img.src = plate;
    let dead = false,
      frame;
    const facets = borders.map((points) => {
      const x = Math.min(...points.map((p) => p[0])) - 16,
        y = Math.min(...points.map((p) => p[1])) - 16;
      const tile = document.createElement("canvas");
      tile.width = Math.max(...points.map((p) => p[0])) - x + 16;
      tile.height = Math.max(...points.map((p) => p[1])) - y + 16;
      return { tile, x, y, points };
    });
    img
      .decode()
      .then(() => {
        if (dead) return;
        for (const { tile, x, y, points } of facets) {
          const b = tile.getContext("2d");
          b.translate(-x, -y);
          b.lineJoin = "round";
          b.lineWidth = 19;
          b.beginPath();
          for (const [px, py] of points) b.lineTo(px, py);
          b.closePath();
          b.stroke();
          b.fill();
          b.globalCompositeOperation = "source-in";
          b.drawImage(img, 0, 0);
        }
        const room = c.closest(".interior");
        const nodes = [];
        function draw(t) {
          if (dead) return;
          ctx.clearRect(0, 0, c.width, c.height);
          facets.forEach(({ tile, x, y }, i) => {
            const dy = motion ? Math.sin(t * 0.00072 + i * 1.49) * 6 : 0;
            if (!nodes[i]?.isConnected)
              nodes[i] = room.querySelector(".facets g[data-slot='" + i + "']");
            if (nodes[i])
              nodes[i].setAttribute("transform", "translate(0 " + dy + ")");
            ctx.drawImage(tile, x, y + dy);
          });
          if (motion) frame = requestAnimationFrame(draw);
        }
        draw(performance.now());
      })
      .catch(() => {});
    return () => {
      dead = true;
      cancelAnimationFrame(frame);
    };
  }, [motion]);
  return (
    <>
      <canvas ref={ref} width="1586" height="992" className="crystalDrift" />
      <Lake motion={motion} />
      <Clockwork motion={motion} />
      <div className="skySilk">
        <i />
        <i />
      </div>
      <div className="pillars" />
      <div className="dusk" />
    </>
  );
}
