// Rebuild the back of the colonnade before drawing the orrery.
export function arcade(c, plate) {
  const xs = [779, 810, 841, 872, 904],
    heights = [326, 329, 330, 329, 326];
  for (let i = 0; i < 4; i++) {
    const x = xs[i],
      w = xs[i + 1] - x,
      y = heights[i];
    c.save();
    c.transform(w / 32, (heights[i + 1] - y) / 32, 0, 1, x, y);
    // Fit the east bay to the curved cornice, including the intrados.
    c.clip(new Path2D("M-1 -3H33V20H26C25 6 7 6 6 20H-1Z"));
    c.transform(1, 0.156, 0, 1, 0, -2);
    c.drawImage(plate, 903, 322, 32, 26, 0, -2, 32, 26);
    c.restore();
    c.save();
    c.translate(x + w / 2, 391);
    c.scale(0.94, i === 1 || i === 2 ? 0.83 : 1);
    c.clip(new Path2D("M0 -33L5 -23L3 -10L1 0H-2L-5 -22Z"));
    c.drawImage(plate, 757, 357, 12, 35, -6, -34, 12, 35);
    c.restore();
  }
  for (let i = 1; i <= 3; i++) {
    const x = xs[i],
      y = heights[i];
    c.save();
    c.translate(x, y);
    c.scale(1, (394 - y) / 68);
    c.clip(
      new Path2D(
        "M0 -24L-4 -15L-2 -10L-4 -3L-8 0L-6 5L-5 14L-7 17L-4 23L-4 55L-7 60V68H7V60L4 55L4 23L7 17L5 14L6 5L8 0L4 -3L2 -10L4 -15Z",
      ),
    );
    c.drawImage(plate, 770, 302, 18, 92, -9, -24, 18, 92);
    c.restore();
  }
}
