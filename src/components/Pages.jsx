import { useEffect, useRef } from "react";
export default function Pages({ motion }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas.getContext("2d");
    let frame,
      last = -100;
    function fly(ms) {
      if (motion) frame = requestAnimationFrame(fly);
      if (ms - last < 33) return;
      last = ms;
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        const t = (ms / (8700 + (i % 5) * 1200) + i * 0.618) % 1,
          a = ms * 0.003 + i * 17;
        const x = 0.38 + 0.54 * t + 0.08 * Math.sin(t * 10 + i);
        const y =
          0.69 - 0.54 * Math.sin(t * 2.8) + 0.11 * Math.sin(i * 53 + t * 7);
        ctx.save();
        ctx.translate(x * w, y * h);
        ctx.rotate(Math.sin(a * 0.4) * 0.85 - 0.48);
        const scale = (0.5 + 0.5 * Math.sin(i * 33) ** 2) * (1.2 - 0.6 * t);
        ctx.scale(scale, scale);
        ctx.globalAlpha = Math.min(1, t * 9, (1 - t) * 6);
        ctx.shadowColor = "#ff982d";
        ctx.shadowBlur = 9;
        const color = ctx.createLinearGradient(-30, 0, 30, 0);
        color.addColorStop(0, "#f6bc6e");
        color.addColorStop(0.5 + 0.32 * Math.sin(a), "#fffce0");
        color.addColorStop(1, "#cd9459");
        ctx.fillStyle = color;
        const lift = 32 * Math.cos(a * 0.7);
        const edge = (j, s) =>
          Math.sin(a + j * 0.08) * 8 +
          j * 0.15 +
          s * lift * (1 + 0.16 * Math.sin(a + j * 0.07));
        ctx.beginPath();
        for (let j = -24; j <= 24; j++) ctx.lineTo(j, edge(j, -1));
        for (let j = 24; j >= -24; j--) ctx.lineTo(j, edge(j, 1));
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#9c512467";
        for (let s = -0.7; s < 0.8; s += 0.16) {
          ctx.beginPath();
          for (let j = -18; j <= 17; j++) ctx.lineTo(j, edge(j, s));
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    fly(0);
    return () => cancelAnimationFrame(frame);
  }, [motion]);
  return (
    <canvas
      ref={ref}
      width="1500"
      height="900"
      aria-hidden="true"
      className="paperFlight"
    />
  );
}
