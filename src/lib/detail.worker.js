// Two-pass cubic reconstruction. Known samples stay fixed and intermediate
// values are bounded to prevent bright halos along the rails and book spines.
function double(src, dst, count, lines, step, lineStep, outStep, outLine) {
  for (let y = 0; y < lines; y++) {
    let i = y * lineStep,
      o = y * outLine;
    for (let x = 0; x < count; x++, i += step, o += 2 * outStep) {
      const a = x ? i - step : i,
        b = x + 1 < count ? i + step : i,
        c = x + 2 < count ? i + 2 * step : b;
      for (let k = 0; k < 3; k++) {
        const p = src[i + k],
          q = src[b + k];
        dst[o + k] = p;
        dst[o + outStep + k] = Math.max(
          Math.min(p, q) - 3,
          Math.min(
            Math.max(p, q) + 3,
            (9 * (p + q) - src[a + k] - src[c + k]) / 16,
          ),
        );
      }
      dst[o + 3] = dst[o + outStep + 3] = 255;
    }
  }
}
self.onmessage = ({ data: bitmap }) => {
  const { width: w, height: h } = bitmap;
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const input = ctx.getImageData(0, 0, w, h).data;
  const temp = new Uint8ClampedArray(8 * w * h),
    out = new ImageData(2 * w, 2 * h);
  double(input, temp, w, h, 4, w * 4, 4, w * 8);
  double(temp, out.data, h, w * 2, w * 8, 4, w * 8, 4);
  canvas.width = w * 2;
  canvas.height = h * 2;
  ctx.putImageData(out, 0, 0);
  const result = canvas.transferToImageBitmap();
  self.postMessage(result, [result]);
};
