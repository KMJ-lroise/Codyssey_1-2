import { useEffect, useRef } from "react";
// Lip, drop, width and sideways travel measured on the original 1536 × 1024 scene.
const falls = [
  [789, 134, 57, 13, -4],
  [866, 145, 35, 5, -2],
  [532, 510, 58, 17, 10],
  [553, 511, 45, 6, 5],
  [467, 732, 124, 23, 8],
  [501, 725, 112, 10, 5],
  [588, 698, 94, 14, 6],
  [850, 528, 106, 19, 0],
  [1071, 735, 183, 28, -10],
  [1113, 745, 128, 13, -4],
  [1212, 770, 112, 16, -8],
  [1237, 766, 97, 8, -3],
];
export default function Falls() {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext("2d");
    if (!ctx) return;
    let frame,
      last = -100;
    const streams = falls.map(([x, y, h, w, dx]) => ({
      x,
      y,
      h,
      w,
      dx,
      drops: Array.from({ length: Math.ceil(w * 1.7) }, () => [
        Math.random(),
        Math.random() - 0.5,
        Math.random(),
        Math.random(),
      ]),
    }));
    const foam = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    foam.addColorStop(0, "#ffffff");
    foam.addColorStop(1, "rgba(170,225,255,0)");
    ctx.fillStyle = foam;
    function render(now) {
      frame = requestAnimationFrame(render);
      if (now - last < 40) return;
      last = now;
      for (const { x, y, h, w } of streams)
        ctx.clearRect(x - w - 22, y - 10, w * 2 + 44, h + 32);
      for (const { x, y, h, w, dx, drops } of streams) {
        for (const [phase, lane, speed, size] of drops) {
          const t =
            (phase + (now * (0.65 + speed * 0.45)) / Math.sqrt(h * 11000)) % 1;
          const d = t * (0.28 + 0.72 * t);
          const px =
            x +
            lane * w * (0.8 + 0.45 * d) +
            dx * (1 - Math.exp(-6 * d)) +
            Math.sin(t * 7 + phase * 21) * 1.4;
          const py = y + h * d;
          const length = (1 + size * 6) * (1 + t * 1.7);
          ctx.globalAlpha = Math.sin(Math.PI * t) * (0.12 + speed * 0.28);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate((-dx / h) * 5 * Math.exp(-6 * d));
          ctx.scale(0.45 + size, length);
          ctx.fillRect(-1, -1, 2, 2);
          ctx.restore();
        }
      }
    }
    render(0);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <canvas
      className="atmos"
      aria-hidden="true"
      ref={ref}
      width="1536"
      height="1024"
    />
  );
}
