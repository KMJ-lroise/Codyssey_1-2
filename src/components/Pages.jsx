import { useEffect, useRef } from "react";
import {
  T,
  stage,
  group,
  box,
  tube,
  ball,
  paint,
  mesh,
  aura,
} from "../lib/stage";
import cover from "../leather.webp";
import parchment from "../manuscript.webp";
import fallback from "../reviews.webp";
const pi = Math.PI;
const clamp = (n) => Math.max(0, Math.min(1, n));
const ease = (n) => {
  const x = clamp(n);
  return x * x * (3 - 2 * x);
};
function texture(url) {
  const map = new T.TextureLoader().load(url);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function leaf(parent, material, w, h) {
  const geo = new T.PlaneGeometry(w, h, 16, 7);
  const shape = mesh(parent, geo, material);
  shape.frustumCulled = false;
  const { position, uv } = geo.attributes;
  return {
    shape,
    bend(phase, arc) {
      for (let i = 0; i < position.count; i++) {
        const u = uv.getX(i),
          v = uv.getY(i);
        position.setZ(
          i,
          arc *
            (Math.sin(pi * u) * 0.75 + Math.sin(v * 4 + phase + u * 2) * 0.45),
        );
      }
      position.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}
function volume(view) {
  const root = group(view.scene),
    gold = paint(0xffbc48, 33, 0xffefa4),
    leather = paint(0x442011),
    edge = paint(0xffda8a);
  const hide = texture(cover),
    paper = texture(parchment);
  const jacket = new T.MeshPhongMaterial({
    map: hide,
    specular: 0x5c3216,
    shininess: 23,
    emissiveMap: hide,
    emissive: 0xa8783a,
  });
  const vellum = new T.MeshPhongMaterial({
    map: paper,
    side: T.DoubleSide,
    emissive: 0x7a4410,
    specular: 0xc39950,
  });
  const pivots = [],
    sheets = [];
  for (const s of [-1, 1]) {
    const pivot = group(root);
    pivots.push([pivot, s]);
    const x = s * 76;
    box(pivot, leather, x, 0, 0, 151, 170, 6);
    mesh(pivot, new T.PlaneGeometry(150, 169), jacket, x, 0, 3.2);
    box(pivot, edge, x, 0, -10, 144, 162, 14);
    mesh(pivot, new T.PlaneGeometry(144, 162), vellum, x, 0, -17.1);
    for (let j = 0; j < 6; j++)
      box(pivot, j % 2 ? edge : gold, x, 81.4, -4 - j * 2.2, 144, 0.85, 1.15);
    for (const side of [-1, 1]) {
      box(pivot, gold, x, 85 * side, 1, 152, 2.2, 6);
      box(pivot, gold, x + side * 74, 0, 2, 2.1, 170, 4);
      for (const y of [-79, 79]) ball(pivot, gold, x + side * 69, y, 4, 2.6);
    }
    for (let n = 0; n < 5; n++) {
      const page = leaf(pivot, vellum, 139, 152);
      page.shape.position.set(x, 6 + n * 2, -21 - n * 4);
      page.shape.rotation.x = -0.13 - n * 0.05;
      page.bend(n, 4 + n * 2.5);
    }
  }
  tube(root, leather, 0, 0, 2, 10, 169);
  for (const y of [-83, -72, -55, 54, 72, 83])
    tube(root, gold, 0, y, 2, 10.6, 3);
  for (let j = 0; j < 8; j++) {
    const turn = group(root, 0, 2, -16);
    const page = leaf(turn, vellum, 134, 152);
    page.shape.position.x = 67;
    sheets.push({ turn, page, j });
  }
  const floating = Array.from({ length: 18 }, (_, i) => {
    const w = 23 + ((i * 13) % 28);
    return leaf(view.scene, vellum, w, w * 1.32);
  });
  aura(root, 0, 86, 0, 270, 0xffae36, 0.86);
  aura(root, 0, -76, 52, 110, 0xff9c24, 0.41);
  const fire = new T.PointLight(0xffbf63, 17000, 460);
  fire.position.set(0, 105, 40);
  root.add(fire);
  return (time, enter) => {
    const t = enter ? time : time + 3;
    const open = enter ? ease((t - 0.25) / 0.94) : 1;
    const settle = enter ? ease((t - 2.05) / 0.91) : 0;
    const zoom = enter ? ease((t - 1.56) / 0.66) * (1 - settle) : 0;
    root.scale.setScalar(
      enter ? 0.03 + ease(t / 1.05) * 0.94 + zoom * 2.25 : 1,
    );
    root.position.set(
      enter ? -245 * (1 - open) - zoom * 90 - settle * 166 : 0,
      enter
        ? -40 * (1 - open) - zoom * 91 - settle * 70
        : Math.sin(t * 1.03) * 6,
      0,
    );
    root.rotation.set(
      0.81 + 0.08 * Math.sin(0.84 * t) - zoom * 0.61,
      0.12 * Math.sin(0.72 * t) + 1.3 * (1 - open),
      0.035 * Math.cos(0.94 * t) - 0.3 * (1 - open),
    );
    for (const [pivot, s] of pivots) {
      pivot.rotation.y = s * (0.22 + 0.03 * Math.cos(t) + 1.08 * (1 - open));
      pivot.rotation.z = s * (0.29 * open);
    }
    for (const { turn, page, j } of sheets) {
      const angle =
        enter && !settle
          ? ease((t - 0.6 - j * 0.112) / 0.64)
          : 0.5 + 0.46 * Math.sin(t * 0.54 + j * 0.88);
      turn.rotation.y = 0.29 + angle * (pi - 0.58);
      turn.rotation.z = 0.12;
      turn.rotation.x = -0.12;
      page.bend(t * 1.6 + j, 10 + 10 * Math.sin(angle * pi));
    }
    floating.forEach(({ shape, bend }, i) => {
      const d = (t / (11 + (i % 5)) + i * 0.618) % 1;
      const close = i < 7,
        side = i % 3 === 0 ? -1 : 1;
      shape.position.set(
        close
          ? side * (54 + 230 * d) + 18 * Math.sin(t + i)
          : -245 + ((i * 157 + 23 * t) % 1040),
        close
          ? 70 + Math.sin(d * pi * 0.72) * 166 + 17 * Math.cos(t * 0.65 + i)
          : 75 + Math.sin(i + t * 0.56) * 99,
        -60 - ((i * 61) % 310),
      );
      shape.rotation.set(
        -0.95 + 0.45 * Math.sin(t + i),
        0.72 * Math.cos(i + 0.77 * t),
        i * 4 + t * 0.26,
      );
      shape.scale.setScalar(
        (close ? 1 : 0.74) *
          Math.min(1, d * 8, (1 - d) * 8) *
          (enter ? open : 1),
      );
      bend(t * 1.63 + i, 9);
    });
  };
}
export default function Pages({ motion, enter = false }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    const view = stage(el, 1120, 540, enter ? 1 : 1.25);
    if (!view) {
      el.style.background = "center/cover url(" + fallback + ")";
      return;
    }
    const render = volume(view),
      start = performance.now();
    let frame;
    function update(now) {
      const t = Math.max(0, (now - start) / 1000);
      render(motion ? t : 0, enter);
      view.draw();
      if (motion || t < 4) frame = requestAnimationFrame(update);
    }
    update(start);
    return () => {
      cancelAnimationFrame(frame);
      view.dispose();
    };
  }, [motion, enter]);
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      className={enter ? "bookEntry" : "magicBook"}
    />
  );
}
