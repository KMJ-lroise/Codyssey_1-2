// Preserve the same stone, carved capitals and lantern light as the east bay.
// Only copy the masonry silhouette, so the sky remains visible through each arch.
export function arcade(c, plate) {
  const xs = [779, 812, 845, 876, 904];
  c.save();
  for (let i = 0; i < 4; i++) {
    const x = xs[i],
      w = xs[i + 1] - x;
    c.save();
    c.translate(x, 322);
    c.scale(w / 31, 1);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(31, 0);
    c.lineTo(31, 19);
    c.bezierCurveTo(27, 1, 4, 1, 0, 19);
    c.closePath();
    c.clip();
    c.transform(1, 0.16, 0, 1, 0, -2);
    c.drawImage(plate, 904, 317, 31, 23, 0, 0, 31, 23);
    c.restore();
  }
  for (const x of xs.slice(1, -1)) {
    const y = 323 + Math.round(2 * Math.cos((x - 845) / 25));
    c.save();
    c.translate(x, y);
    c.clip(
      new Path2D(
        "M-1 -25L-4 -19L-2 -11L-3 -3L-9 0L-8 4L-5 6L-7 15L-4 20L-4 53L-7 59L-7 64H7L7 59L4 53L4 20L7 15L5 6L8 4L9 0L3 -3L2 -11L4 -19L1 -25Z",
      ),
    );
    c.drawImage(plate, 895, 302, 18, 88, -9, -25, 18, 89);
    c.restore();
  }
  c.restore();
}
