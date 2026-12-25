// Advect the actual painted rock/water texture down curved streams. A pair of
// staggered texture samples keeps the current continuous when a cycle wraps.
export function waterfall(source, falls) {
  const scratch = document.createElement("canvas");
  scratch.width = 1536;
  scratch.height = 1024;
  const brush = scratch.getContext("2d", { willReadFrequently: true });
  brush.drawImage(source, 0, 0);
  const strips = falls.map((rows) => {
    const left = Math.min(...rows.map((r) => r[1])) - 1,
      y = rows[0][0],
      width = Math.max(...rows.map((r) => r[2])) - left + 2,
      h = rows.at(-1)[0] - y + 1;
    const input = brush.getImageData(left, y, width, h).data;
    const output = brush.createImageData(width, h);
    const cells = [];
    for (let j = 1; j < h - 1; j++) {
      const v = j / h,
        k = rows.findIndex((row) => row[0] > y + j);
      const a = rows[k - 1],
        b = rows[k],
        f = (y + j - a[0]) / (b[0] - a[0]);
      const lo = a[1] + f * (b[1] - a[1]) - left,
        hi = a[2] + f * (b[2] - a[2]) - left;
      for (let i = Math.ceil(lo); i < hi; i++) {
        const offset = (j * width + i) * 4;
        const opacity = Math.min(
          1,
          (i - lo) / 2,
          (hi - i) / 2,
          j / 3,
          (h - j) / 4,
        );
        output.data[offset + 3] = Math.round(255 * opacity);
        const range = Math.min(j, h - j - 2, 9 + v * 18);
        cells.push([
          offset,
          range,
          Math.sqrt(v + 0.03) * 12 + i * 0.39,
          1.5 + 0.22 * Math.sin(i * 7 + left),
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
          0.105 * Math.sin(seed - time * speed * 6.28) +
          0.055 * Math.sin(2.7 * seed - time * speed * 16.95);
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
