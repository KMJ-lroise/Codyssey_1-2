import {
  group,
  stage,
  paint,
  T,
  ball,
  hoop,
  aura,
  mesh,
  batch,
  tau,
} from "./stage";
// Wrap an engraved scale around both faces of a rotating metal band.
function scaleMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 4096;
  canvas.height = 96;
  const c = canvas.getContext("2d"),
    g = c.createLinearGradient(0, 0, 0, 96);
  [
    "#451c0e",
    "#fff1aa",
    "#905623",
    "#35152a",
    "#703911",
    "#ffdf88",
    "#481c12",
  ].forEach((color, i) => g.addColorStop(i / 6, color));
  c.fillStyle = g;
  c.fillRect(0, 0, 4096, 96);
  c.fillStyle = "#ffdb84";
  c.textAlign = "center";
  c.font = "bold 36px serif";
  for (let i = 0; i < 256; i++) {
    const x = i * 16;
    c.fillRect(x, 17, 3, i % 4 ? 8 : 16);
    c.fillRect(x, 70, 3, 9);
    if (i % 16 === 0) c.fillText(["✦", "☾", "✧", "☉"][(i / 16) % 4], x + 8, 62);
    if (i % 16 === 8) c.fillText(String((i / 8) * 10) + "°", x, 62);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshPhongMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.16,
    specularMap: map,
    side: T.DoubleSide,
    emissiveMap: map,
    emissive: 0x684429,
  });
}
import { tube } from "./stage";
function sunMaterial() {
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 768;
  const b = c.getContext("2d"),
    g = b.createLinearGradient(0, 0, 0, 768);
  ["#322043", "#523668", "#aa5725", "#ffb02f", "#fff9a3", "#ff8526"].forEach(
    (v, i) => g.addColorStop(i / 5, v),
  );
  b.fillStyle = g;
  b.fillRect(0, 0, 1536, 768);
  let seed = 812;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  b.shadowColor = "#ffcd49";
  b.shadowBlur = 12;
  for (let i = 0; i < 1100; i++) {
    const x = rand() * 1536,
      y = rand() * 768,
      r = rand() ** 4 * 5 + 0.6;
    b.fillStyle = "rgba(255,247,172," + (0.2 + rand() * 0.8) + ")";
    b.beginPath();
    b.arc(x, y, r, 0, tau);
    b.fill();
    if (i % 19 === 0) {
      b.strokeStyle = "#ffeca9";
      b.lineWidth = 2;
      b.beginPath();
      b.moveTo(x, y);
      b.lineTo(x + rand() * 160 - 80, y + rand() * 120 - 60);
      b.stroke();
    }
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshPhongMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffdaa8,
    shininess: 32,
    specular: 0xffedac,
  });
}
export function instrument(scene, inside) {
  const root = group(scene, inside ? 22 : 0, inside ? 338 : 0, 0);
  if (inside) root.scale.setScalar(1.48);
  const gold = paint(0x8b4418, 35, 0xffb964),
    bright = paint(0xe89c39, 45, 0xffefad),
    scale = scaleMaterial();
  bright.emissive.setHex(0x573009);
  const core = group(root);
  ball(core, sunMaterial(), 0, 0, 0, 36);
  for (let i = 0; i < 5; i++)
    hoop(core, bright, 36.3, 0.34).rotation.set(0.8, i * 0.82, i * 0.92);
  aura(root, 0, -9, 37, 100, 0xffb340, 0.32);
  aura(root, 0, 0, -40, 152, 0xffac2d, 0.42);
  if (!inside) {
    tube(root, gold, 0, -88, 0, 4, 39, "y", 2);
    for (const y of [-77, -86, -97, -101]) tube(root, bright, 0, y, 0, 7, 2);
    ball(root, bright, 0, -80, 0, 6);
  }
  const rings = [
    [128, 1.34, 0.2, -0.19, 7],
    [91, 0.41, 1.2, 0.16, 5.6],
    [78, 1.0, 1.02, -0.24, 3.6],
    [110, 1.36, -0.29, 0.18, 3.2],
    [65, 0.86, -0.74, 0.32, 2.6],
  ].map(([r, tilt, angle, speed, w], i) => {
    const frame = group(root),
      band = group(frame);
    frame.rotation.set(tilt, 0, angle, "ZXY");
    for (const s of [-1, 1]) {
      const face = new T.CylinderGeometry(
        r + s * 0.67,
        r + s * 0.67,
        w,
        160,
        1,
        true,
      );
      mesh(band, face, scale).rotation.x = Math.PI / 2;
      hoop(band, bright, r, 0.68, 0, 0, (s * w) / 2, 160);
      hoop(band, gold, r - 0.9, 0.38, 0, 0, (s * w) / 2, 160);
    }
    for (let k = 0; k < 16; k++) {
      const a = (k * tau) / 16;
      ball(
        band,
        bright,
        r * Math.cos(a),
        r * Math.sin(a),
        w / 2,
        k % 4 ? 0.72 : 1.7,
      );
    }
    const satellite = group(band, r, 0, 0);
    ball(satellite, gold, 0, 0, 0, i < 2 ? 5.4 : 3.2);
    hoop(satellite, bright, i < 2 ? 7 : 4, 0.65).rotation.x = 1.31;
    aura(satellite, 0, 1, 5, 17, 0xffc353, 0.52);
    batch(band);
    return (t) => {
      frame.rotation.z = angle + speed * t * 0.32;
      band.rotation.z = t * speed + i * 1.8;
    };
  });
  let rim;
  if (inside) {
    // Elliptical housing, with its own physically rotating engraved bezel.
    const carrier = group(scene, -40, 93, -260);
    carrier.scale.y = 0.496;
    rim = group(carrier);
    const metal = scaleMaterial();
    metal.map.wrapS = T.RepeatWrapping;
    metal.map.repeat.x = 3;
    const strip = new T.RingGeometry(512, 537, 384, 1);
    const uv = strip.attributes.uv;
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, (j % 385) / 384, Math.floor(j / 385));
    mesh(rim, strip, metal);
    for (const r of [511, 515, 535, 539])
      hoop(rim, r === 511 || r === 539 ? gold : bright, r, 2, 0, 0, 2, 384);
    for (let i = 0; i < 48; i++) {
      const a = (tau * i) / 48;
      ball(
        rim,
        bright,
        524 * Math.cos(a),
        524 * Math.sin(a),
        2,
        i % 4 ? 1.7 : 4.6,
      );
    }
    // Leave the bottom of the arch behind the stage.
    const cut = new T.Plane(new T.Vector3(0, 1, 0), 84);
    batch(rim);
    rim.traverse((o) => {
      if (o.material) o.material.clippingPlanes = [cut];
    });
  }
  return (t) => {
    core.rotation.z = t * 0.12;
    rings.forEach((fn) => fn(t));
    if (rim) rim.rotation.z = -t * 0.067;
  };
}
