// Advect the actual painted rock/water texture down curved streams. A pair of
// staggered texture samples keeps the current continuous when a cycle wraps.
export function waterfall(source, falls) {
  const scratch = document.createElement("canvas");
  scratch.width = 1536;
  scratch.height = 1024;
  const brush = scratch.getContext("2d", { willReadFrequently: true });
  brush.drawImage(source, 0, 0);
  const strips = falls.map(([x, y, h, w, bend]) => {
    const width = w + Math.abs(bend) + 4,
      left = Math.floor(x - w / 2 + Math.min(0, bend)) - 2;
    const input = brush.getImageData(left, y, width, h).data;
    const output = brush.createImageData(width, h);
    const cells = [];
    for (let j = 1; j < h - 1; j++) {
      const v = j / h,
        center = x - left + bend * (1 - Math.exp(-6 * v));
      for (let i = 1; i < width - 1; i++) {
        const u = (i - center) / (0.5 * w);
        if (Math.abs(u) >= 1) continue;
        const offset = (j * width + i) * 4;
        const opacity = Math.min(1, (1 - Math.abs(u)) * 5, v * 12, (1 - v) * 15);
        output.data[offset + 3] = Math.round(255 * opacity);
        const range = Math.min(j, h - j - 2, 9 + v * 18);
        cells.push([
          offset,
          range,
          Math.sqrt(v + 0.03) * 12 + i * 0.39,
          1.5 + 0.22 * Math.sin(i * 7 + x),
        ]);
      }
    }
    return { left, y, width, h, input, output, cells };
  });
  return (ctx, ms) => {
    const time = ms * 0.001;
    for (const { left, y, width, h, input, output, cells } of strips) {
      const data = output.data;
      for (let i = 0; i < cells.length; i++) {
        const [at, range, seed, speed] = cells[i];
        const phase = (time * speed + seed * 0.035) % 1;
        const stride = 4 * width,
          ua = (0.5 - phase) * range,
          ub = (0.5 - ((phase + 0.5) % 1)) * range;
        const a = at + stride * Math.floor(ua),
          b = at + stride * Math.floor(ub);
        const fa = ua - Math.floor(ua),
          fb = ub - Math.floor(ub);
        const blend = 0.5 - 0.5 * Math.cos(phase * 6.283);
        const light =
          1 +
          0.15 * Math.sin(seed - time * speed * 6.28) +
          0.09 * Math.sin(2.7 * seed - time * speed * 16.95);
        for (let k = 0; k < 3; k++)
          data[at + k] =
            light *
            ((input[a + k] * (1 - fa) + input[a + k + stride] * fa) * blend +
              (input[b + k] * (1 - fb) + input[b + k + stride] * fb) *
                (1 - blend));
      }
      brush.putImageData(output, left, y);
      ctx.drawImage(scratch, left, y, width, h, left, y, width, h);
    }
  };
}
