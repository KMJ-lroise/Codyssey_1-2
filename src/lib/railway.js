// Distance is measured in carriage lengths. The same projected track drives
// the bogies, locomotive and the chimney, including the tunnel behind Cinema.
const rail = document.createElementNS("http://www.w3.org/2000/svg", "path");
rail.setAttribute(
  "d",
  `M1770 617 C1605 617 1558 634 1490 681
 C1412 735 1215 729 1080 697 C909 656 854 588 994 552
 C1112 527 1110 493 1019 502 C832 519 811 511 704 498
 C623 488 548 509 603 549 C728 638 578 681 295 694
 C164 699 37 686 30 750 C21 824 309 957 627 1036
 C795 1084 960 1123 1220 1190`,
);
const samples = [];
let distance = 0;
for (let i = 0, len = rail.getTotalLength(); i <= len; i++) {
  const { x, y } = rail.getPointAtLength(i);
  const scale = 0.34 + Math.max(0, y - 490) * 0.00148;
  distance += 1 / scale;
  samples.push({ x, y, scale, distance });
}
function at(d) {
  let a = 0,
    b = samples.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (samples[m].distance > d) b = m;
    else a = m;
  }
  const p = samples[a],
    q = samples[b],
    f = Math.max(0, Math.min(1, (d - p.distance) / (q.distance - p.distance)));
  return {
    x: p.x + (q.x - p.x) * f,
    y: p.y + (q.y - p.y) * f,
    s: p.scale + (q.scale - p.scale) * f,
  };
}
const gold = "#efb656";
function coach(c, d, i, time) {
  const loco = i === 0,
    p = at(d),
    front = at(d + 36),
    rear = at(d - 36);
  const angle = Math.atan2(front.y - rear.y, front.x - rear.x);
  const side = Math.cos(angle),
    facing = side < 0 ? -1 : 1;
  const length = Math.hypot(front.x - rear.x, front.y - rear.y) / (72 * p.s);
  const tilt = Math.sin(angle) * facing;
  const width = Math.max(0.27, Math.abs(side)) * length;
  const slope = Math.sin(angle) * length;
  function line(x, y, u, v, color, w = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  function box(x, y, w, h, r, fill, edge) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = 1.2;
      c.stroke();
    }
  }
  function circle(x, y, r, color, edge) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = 1.25;
      c.stroke();
    }
  }
  function metal(y, h, colors) {
    const grad = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((v, j) => grad.addColorStop(j / (colors.length - 1), v));
    return grad;
  }
  c.save();
  c.translate((front.x + rear.x) / 2, (front.y + rear.y) / 2);
  c.scale(p.s, p.s);
  const brass = metal(-58, 39, ["#ffdd8a", "#944118", "#fdda92", "#663820"]);
  const iron = metal(-55, 33, ["#20192e", "#68657b", "#302838", "#100f1f"]);
  const paint = metal(-66, 52, ["#431a2a", "#af3540", "#681a29", "#330f21"]);
  const glass = metal(-53, 20, ["#fb9631", "#fff4c2", "#ffad3a"]);
  // Shear along the projected rail while gravity stays vertical.
  c.save();
  c.transform(facing * width, slope, 0, 1, 0, 0);
  box(-49, -17, 98, 10, 2, "#151223", "#9f7040");
  box(-44, -25, 88, 10, 2, "#351821", gold);
  const roof = metal(-76, 16, ["#100f20", "#645068", "#252139", "#100f21"]);
  if (loco) {
    box(-42, -67, 33, 45, 3, paint, gold);
    box(-46, -72, 40, 9, 4, roof, gold);
    box(-36, -59, 19, 20, 2, glass, gold);
    line(-26, -59, -26, -39, "#692418", 2);
    box(-13, -54, 53, 31, 9, iron, gold);
    for (const n of [-9, 8, 25, 37]) line(n, -51, n, -25, gold, 2);
    for (const [x, h] of [
      [0, 12],
      [23, 24],
    ]) {
      box(x - 5, -53 - h, 10, h, 2, "#2e1e24", gold);
      box(x - 8, -55 - h, 16, 5, 2, brass, gold);
    }
    line(-9, -32, 38, -32, "#d78939", 1.1);
    line(-8, -45, 36, -45, "#e8cb8c", 0.7);
    box(-36, -35, 17, 9, 1, "#511d16", gold);
    circle(-28, -30, 2, gold);
    box(34, -24, 15, 10, 2, "#8d2318", gold);
  } else {
    box(-44, -66, 88, 51, 4, paint, gold);
    box(-45, -73, 90, 12, 6, roof, gold);
    box(-31, -76, 62, 5, 2, "#251e34", "#b38355");
    for (let x = -33; x < 37; x += 17) line(x, -72, x, -62, "#b3855a", 1);
    for (let j = -38; j < 40; j += 13) {
      box(j, -55, 9, 21, 2, glass, "#cd7e34");
      line(j, -48, j + 9, -48, "#a75921");
    }
    for (let y of [-60, -30, -21]) line(-43, y, 43, y, gold, 1);
    for (let x = -39; x < 38; x += 9) circle(x, -25, 1, "#ffce84");
  }
  c.restore();
  const end = slope > 0 ? 41 : -41;
  const ex = end * facing * width,
    ey = end * slope;
  if (!loco || end < 0) {
    const breadth = 5 + Math.abs(tilt) * 30;
    box(ex - breadth / 2, ey - 67, breadth, 50, 3, "#371b27", gold);
    if (breadth > 14) box(ex - 5, ey - 55, 10, 18, 1, glass);
  }
  for (const n of [-31, -14, 14, 31]) {
    const axle = at(d + n),
      r = loco && n < 0 ? 9 : 7;
    const x = (axle.x - (front.x + rear.x) / 2) / p.s,
      y = (axle.y - (front.y + rear.y) / 2) / p.s - r;
    c.save();
    c.translate(x, y);
    c.scale(Math.max(0.34, Math.abs(side)), 1);
    circle(0, 0, r, "#151427", "#f3c07d");
    c.rotate((d / r) * facing);
    for (let j = 0; j < 5; j++) {
      c.rotate(Math.PI / 5);
      line(-r + 1, 0, r - 1, 0, "#a97847", 1);
    }
    circle(0, 0, 2.5, gold);
    c.restore();
  }
  if (loco) {
    const x = 40 * facing * width,
      y = 40 * slope - 39;
    for (let n = -3; n <= 3; n++)
      line(x + n * 2, y + 23, x + n * 4 + 4 * facing, y + 35, "#f4bd57", 1.5);
    line(
      x - 12 + 4 * facing,
      y + 35,
      x + 12 + 4 * facing,
      y + 35,
      "#86432a",
      3,
    );
    circle(x, y, 14, "#31243a", gold);
    circle(x, y, 11, brass, gold);
    const glow = c.createRadialGradient(x, y, 1, x, y, 48);
    glow.addColorStop(0, "#ffeda4");
    glow.addColorStop(0.25, "#ff9e36a6");
    glow.addColorStop(1, "#ff932000");
    circle(x, y, 48, glow);
    circle(x, y, 7, "#fffce4");
  }
  c.restore();
}
export function train(ctx, elapsed, model) {
  const t = elapsed * 0.116;
  // First frame shows the engine in the foreground. Subsequent trips enter at the right edge.
  const head = (distance - 780 + t) % distance;
  const positions = [0, 1, 2]
    .map((i) => ({ i, d: head - i * 95 }))
    .filter((v) => v.d > 0);
  ctx.save();
  // The train vanishes behind the rock between the cinema and observatory.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(1060, 0);
  ctx.lineTo(1050, 498);
  ctx.lineTo(987, 545);
  ctx.lineTo(976, 580);
  ctx.lineTo(1536, 580);
  ctx.lineTo(1536, 1024);
  ctx.lineTo(0, 1024);
  ctx.closePath();
  ctx.clip();
  positions.sort((a, b) => at(a.d).y - at(b.d).y);
  if (model) model.render(ctx, positions, at);
  else for (const { d, i } of positions) coach(ctx, d, i, t);
  const chimney = at(head + 23);
  if (
    chimney.y - 79 * chimney.s < 1024 &&
    chimney.x < 1540 &&
    !(chimney.x > 985 && chimney.y > 515 && chimney.y < 555)
  ) {
    for (let i = 0; i < 28; i++) {
      const age = (elapsed / 1850 + i / 28) % 1;
      const pos = at(head + 23 - age * 160);
      const x = pos.x + Math.sin(age * 7 + i) * age * 9 * pos.s;
      const y = pos.y - pos.s * (78 + age * 99);
      const size = pos.s * (5 + 33 * age);
      const g = ctx.createRadialGradient(x, y, 0, x, y, size);
      g.addColorStop(0, "rgba(254,245,255," + 0.58 * (1 - age) + ")");
      g.addColorStop(1, "rgba(212,214,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - size, y - size, size * 2, size * 2);
    }
  }
  ctx.restore();
}
