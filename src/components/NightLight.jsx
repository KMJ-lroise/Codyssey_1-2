import { useContext, useEffect, useRef } from "react";
import { Settings } from "../hooks/useSettings";

const clamp = (n) => Math.min(1, Math.max(0, n));
const mix = (a, b, t) => a + (b - a) * t;
// Keep the original illustration intact. Separate amber light sources from the sky.
function illuminate(canvas, image) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: w, height: h } = canvas;
  ctx.drawImage(image, 0, 0, w, h);
  const frame = ctx.getImageData(0, 0, w, h),
    pixels = frame.data;
  for (let y = 0, i = 0; y < h; y++) {
    const sky = clamp((390 - y) / 260);
    for (let x = 0; x < w; x++, i += 4) {
      const r = pixels[i],
        g = pixels[i + 1],
        b = pixels[i + 2];
      const horizon = clamp(2 - ((x - 650) / 126) ** 2 - ((y - 290) / 80) ** 2);
      const amber =
        clamp((r - g + 12) / 25) *
        clamp((r - b - 3) / 42) *
        clamp((g - b + 18) / 25) *
        (1 - horizon);
      const turquoise = clamp((g - r) / 55) * clamp((b - r) / 45);
      const white = clamp((Math.min(r, g, b) - 184) / 64) * (1 - horizon);
      const light = Math.max(amber, white, turquoise);
      const v =
        (0.26 * r + 0.6 * g + 0.14 * b) *
        (1 - 0.47 * sky) *
        (0.82 + 0.18 * clamp((r + g + b - 400) / 270));
      const glow = Math.max(0, v - 145);
      pixels[i] = mix(3 + v * 0.24 + glow * 0.84, r * 1.24, light);
      pixels[i + 1] = mix(7 + v * 0.49 + glow * 0.46, g * 1.13, light);
      pixels[i + 2] = mix(19 + v * 0.99, b * 0.94, light);
    }
  }
  ctx.putImageData(frame, 0, 0);
  ctx.globalCompositeOperation = "screen";
  function glow(x, y, size, color) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "transparent");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }
  for (const [x, y, size] of [
    [318, 875, 66],
    [297, 612, 60],
    [415, 622, 84],
    [1188, 646, 90],
    [854, 490, 66],
    [850, 270, 67],
    [319, 415, 103],
    [197, 403, 80],
    [487, 134, 45],
    [1400, 410, 60],
  ]) {
    glow(x, y, size, "#ff932b88");
  }
  glow(650, 286, 135, "#79cfff66");
  let seed = 347;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) {
    const x = random() * w,
      y = random() * 270;
    if ((y > 80 && x < 465) || (x > 715 && x < 981) || (x > 1100 && y > 183))
      continue;
    const size = random() ** 5;
    ctx.fillStyle = "rgba(209,233,255," + (0.26 + 0.7 * size) + ")";
    ctx.beginPath();
    ctx.arc(x, y, 0.35 + size * 0.8, 0, Math.PI * 2);
    ctx.fill();
    if (size > 0.87) glow(x, y, 6, "#81baff91");
  }
}
export default function NightLight({ src }) {
  const ref = useRef(null);
  const { sky } = useContext(Settings);
  useEffect(() => {
    const canvas = ref.current;
    if (sky !== "밤" || canvas.dataset.ready) return;
    const image = new Image();
    image.onload = () => {
      illuminate(canvas, image);
      canvas.dataset.ready = "true";
    };
    image.src = src;
    return () => {
      image.onload = null;
    };
  }, [sky, src]);
  return (
    <canvas
      ref={ref}
      className="night-light"
      width="1536"
      height="1024"
      aria-hidden="true"
    />
  );
}
