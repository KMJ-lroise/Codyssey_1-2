const clamp = (n) => Math.min(1, Math.max(0, n));
const mix = (a, b, t) => a + (b - a) * t;
// Keep the original illustration intact. Separate amber light sources from the sky.
export function illuminate(canvas, image) {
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
      const horizon =
        (1 - clamp((x - 671) / 12)) *
        clamp(2 - ((x - 650) / 126) ** 2 - ((y - 290) / 80) ** 2);
      const amber =
        clamp((r - g + 12) / 25) *
        clamp((r - b - 3) / 42) *
        clamp((g - b + 18) / 25) *
        (1 - horizon);
      const turquoise = clamp((g - r) / 55) * clamp((b - r) / 45);
      const white = clamp((Math.min(r, g, b) - 184) / 64) * (1 - horizon);
      // Sunset clouds share the lantern palette. Stop the sky grade above each lamp.
      const ceiling = Math.min(
        316,
        279 + Math.abs(x - 698) * 1.2,
        291 + Math.abs(x - 711),
        301 + Math.abs(x - 747),
        271 + Math.abs(x - 975) * 0.6,
      );
      const clouds =
        clamp((x - 658) / 16) *
        clamp((983 - x) / 28) *
        clamp((y - 202) / 25) *
        clamp((ceiling - y) / 4);
      const light = Math.max(amber, white, turquoise) * (1 - clouds);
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
    [297, 612, 60],
    [415, 622, 84],
    [1188, 646, 90],
    [854, 490, 66],
    [319, 415, 103],
    [197, 403, 80],
    [487, 134, 45],
    [1400, 410, 60],
  ]) {
    glow(x, y, size, "#ff932b88");
  }
  glow(650, 286, 108, "#93cfff90");
  glow(655, 287, 42, "#c3e8ffda");
  glow(655, 287, 19, "#ffffff");
  glow(488, 137, 57, "#ffdf9588");
  ctx.save();
  ctx.shadowColor = "#ffde95";
  ctx.shadowBlur = 8;
  ctx.fillStyle = "#fffce4";
  ctx.beginPath();
  ctx.arc(655, 287, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(488, 114);
  ctx.bezierCurveTo(472, 138, 489, 157, 509, 149);
  ctx.bezierCurveTo(480, 168, 454, 131, 488, 114);
  ctx.fill();
  ctx.restore();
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
