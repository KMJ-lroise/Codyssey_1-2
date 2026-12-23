import {
  T,
  paint,
  light,
  stage,
  box,
  ball,
  hoop,
  tube,
  group,
  aura,
  batch,
  tau,
} from "./stage";
function wagon(root, engine) {
  const body = group(root);
  const gold = paint(0xd79840, 38, 0xffec95),
    brass = paint(0x98612a),
    red = paint(0x871431),
    black = paint(0x171325),
    iron = paint(0x201830, 58, 0xffd3a8),
    ruby = paint(0x4b1123),
    glass = light(0xff8c35),
    bulb = light(0xfff3ac);
  const wheels = [];
  box(body, black, 0, 14, 0, 96, 10, 30);
  for (const x of [-23, 23]) box(body, iron, x, 10, 0, 34, 8, 24);
  box(body, red, 0, 20, 0, 89, 5, 34);
  box(body, gold, 0, 22, 0, 89, 1.2, 35);
  for (const x of [-32, -13, 13, 32]) {
    const r = engine && x < 0 ? 10 : 7;
    const axle = group(body, x, r, 0);
    wheels.push([axle, r, x]);
    tube(axle, black, 0, 0, 0, 2, 30, "z");
    for (const side of [-1, 1]) {
      const z = side * 14;
      tube(axle, iron, 0, 0, z, r, 3, "z");
      hoop(axle, gold, r - 0.7, 0.65, 0, 0, z + side * 1.7, 24);
      for (let j = 0; j < 5; j++)
        box(axle, brass, 0, 0, z + side * 1.8, r * 1.72, 1, 1).rotation.z =
          (j * Math.PI) / 5;
      tube(axle, gold, 0, 0, z + side * 2, 2.3, 2, "z");
    }
    batch(axle);
  }
  const cx = engine ? -28 : 0,
    w = engine ? 30 : 87;
  box(body, red, cx, 42, 0, w, 39, 30);
  for (const z of [-15.3, 15.3]) {
    for (const y of [26, 32, 58, 62]) box(body, gold, cx, y, z, w, 1, 0.8);
    for (let j = 0; j < (engine ? 2 : 6); j++) {
      const x = cx + (j - (engine ? 0.5 : 2.5)) * 13;
      box(body, brass, x, 46, z, 11, 22, 1.35);
      box(body, glass, x, 46, z, 9, 19, 1.8);
      box(body, bulb, x, 43, z, 8, 12, 2);
      box(body, red, x, 50, z, 10, 1.3, 2.3);
      box(body, ruby, x, 29, z, 9, 4, 1.2);
      const face = z + Math.sign(z) * 1.15;
      box(body, gold, x, 29, face, 2.6, 2.6, 0.6).rotation.z = Math.PI / 4;
      for (const side of [-1, 1]) {
        ball(body, gold, x + side * 4, 29, face, 0.68);
        box(body, brass, x + side * 4.7, 46, face, 0.62, 21, 0.6);
        box(body, ruby, x + side * 3.6, 47, face, 1.3, 16, 0.4).rotation.z =
          side * 0.065;
      }
      box(body, brass, x, 54, face, 9, 0.9, 0.6);
      box(body, gold, x, 35.8, face, 11, 0.9, 1.2);
    }
    for (const x of [cx - w / 2 + 1, cx + w / 2 - 1])
      box(body, gold, x, 43, z, 1.6, 39, 1.5);
  }
  const roof = tube(body, iron, cx, 61, 0, 17, w + 4, "x");
  roof.scale.x = 0.53;
  for (const x of [cx - w / 2 - 2, cx, cx + w / 2 + 2]) {
    const band = hoop(body, gold, 17, 0.75, x, 61, 0, 40);
    band.rotation.y = tau / 4;
    band.scale.y = 0.53;
  }
  for (const x of engine ? [-43] : [-44, 44]) {
    box(body, ruby, x, 39, 0, 2, 34, 15);
    box(body, gold, x, 47, 0, 2.5, 19, 11);
    box(body, glass, x, 47, 0, 3, 17, 9);
  }
  for (let x = cx - w / 2 + 5; x < cx + w / 2; x += 9) {
    const seam = hoop(body, brass, 17.18, 0.35, x, 61, 0, 40);
    seam.rotation.y = tau / 4;
    seam.scale.y = 0.53;
  }
  if (engine) {
    for (const side of [-1, 1]) {
      tube(body, gold, 14, 43, side * 15.5, 0.74, 54, "x");
      for (let x = -10; x < 42; x += 5)
        ball(body, brass, x, 39, side * 15, 0.74);
      for (const x of [-9, 13, 37])
        tube(body, brass, x, 39, side * 15.6, 0.84, 10);
      box(body, ruby, 14, 26, side * 16, 54, 4, 2);
      box(body, gold, 14, 27, side * 17, 55, 0.64, 0.6);
    }
    for (let j = 0; j < 16; j++)
      ball(
        body,
        gold,
        45,
        38 + 12.6 * Math.cos((j * tau) / 16),
        12.6 * Math.sin((j * tau) / 16),
        0.87,
      );
    tube(body, iron, 14, 38, 0, 15, 56, "x");
    for (const x of [-12, -6, 9, 28, 42])
      tube(body, gold, x, 38, 0, 15.6, 1.6, "x");
    for (const z of [-15, 15]) tube(body, brass, 14, 34, z, 1.25, 54, "x");
    for (const [x, h] of [
      [0, 10],
      [23, 22],
    ]) {
      tube(body, black, x, 51 + h / 2, 0, 5, h, "y", 7);
      tube(body, gold, x, 53, 0, 7, 2);
      tube(body, brass, x, 51 + h, 0, 7, 6, "y", 9);
      tube(body, gold, x, 54 + h, 0, 9, 1.8);
      tube(body, black, x, 55 + h, 0, 7, 1);
    }
    tube(body, black, 43, 38, 0, 14, 4, "x");
    tube(body, gold, 46, 38, 0, 11, 3, "x");
    tube(body, bulb, 48, 38, 0, 8, 2, "x");
    aura(body, 51, 38, 0, 67, 0xffb534);
    box(body, red, 45, 19, 0, 6, 5, 36);
    for (let n = -5; n <= 5; n++)
      box(body, gold, 50, 11, n * 3, 1.3, 15, 1.3).rotation.z = 0.58;
    box(body, brass, 54, 5, 0, 3, 2, 36);
    for (const z of [-17, 17]) tube(body, gold, -22, 11, z, 1.35, 32, "x");
  } else {
    box(body, iron, 0, 70, 0, 60, 4, 11);
    for (const x of [-29, -14, 0, 14, 29]) box(body, brass, x, 72, 0, 1, 1, 11);
  }
  batch(body);
  return { body, wheels };
}
export function express() {
  const canvas = document.createElement("canvas"),
    view = stage(canvas, 436, 304, 2);
  if (!view) return null;
  const cars = [true, false, false].map((engine) => wagon(view.scene, engine));
  const pitch = 0.475,
    sin = Math.sin(pitch);
  return {
    dispose: view.dispose,
    render(ctx, positions, at) {
      if (!positions.length) return;
      const base = at(
        positions.reduce((s, p) => s + p.d, 0) / positions.length,
      );
      const ox = Math.round(base.x),
        oy = Math.round(base.y - 36);
      for (const { body } of cars) body.visible = false;
      for (const { d, i } of positions) {
        const { body, wheels } = cars[i],
          p = at(d),
          a = at(d - 34),
          b = at(d + 34);
        const angle = Math.atan2(-(b.y - a.y) / sin, b.x - a.x);
        const stretch = Math.hypot(b.x - a.x, (b.y - a.y) / sin) / (68 * p.s);
        body.visible = true;
        body.rotation.set(pitch, angle, 0, "XYZ");
        body.scale.set(p.s * stretch, p.s, p.s);
        body.position.set(p.x - ox, oy - p.y, (p.y - oy) / Math.tan(pitch));
        for (const [axle, r, x] of wheels) {
          const q = at(d + x),
            dx = (q.x - p.x) / p.s,
            dz = (q.y - p.y) / (sin * p.s);
          axle.position.set(
            (Math.cos(angle) * dx - Math.sin(angle) * dz) / stretch,
            r,
            Math.sin(angle) * dx + Math.cos(angle) * dz,
          );
          axle.rotation.z = -d / r;
        }
      }
      view.draw();
      ctx.drawImage(canvas, ox - 218, oy - 152, 436, 304);
    },
  };
}
