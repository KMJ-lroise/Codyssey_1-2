import { useEffect, useRef } from "react";
import { leaves, ribbon, flyingBooks } from "../lib/library";
import {
  T,
  stage,
  group,
  box,
  paint,
  mesh,
  aura,
  tube,
  ball,
  batch,
} from "../lib/stage";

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
// Map the two different gilt boards and rounded spine directly from the library artwork.
function binding(parent, material, side) {
  const geo = new T.PlaneGeometry(1, 1, 40, 28);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    let x, y, z, s, t;
    if (side) {
      const right = side === 1;
      const f = right ? u : 1 - u;
      const inner = (right ? 523 : 477) + (right ? 10 : -11) * v;
      const outer = right ? 714 + 86 * v : 291 - 101 * v;
      const upper = 623 - 84 * f + 6 * Math.sin(f * pi);
      const lower = 787 - 90 * f;
      s = inner + (outer - inner) * f;
      t = lower + (upper - lower) * v;
      x = side * (8 + (91 + 52 * v) * f);
      y = (v - 0.5) * 170;
      z = 4 + 2 * Math.sin(f * pi);
    } else {
      x = 10.3 * (2 * u - 1);
      y = (v - 0.5) * 170;
      z = 5 + 7 * Math.sin(pi * u);
      s = 477 - 11 * v + (46 + 21 * v) * u;
      t = 787 - 164 * v + 4 * Math.sin(pi * u);
    }
    position.setXYZ(i, x, y, z);
    uv.setXY(i, s / 1672, 1 - t / 941);
  }
  geo.computeVertexNormals();
  mesh(parent, geo, material);
}
function volume(view) {
  const root = group(view.scene),
    gold = paint(0xffbc48, 33, 0xffefa4);
  const paper = texture(parchment);
  const engraved = texture(fallback);
  const jacket = new T.MeshPhongMaterial({
    map: engraved,
    bumpMap: engraved,
    bumpScale: 1.35,
    emissiveMap: engraved,
    emissive: 0xa26c32,
    specular: 0x957043,
    shininess: 48,
    side: T.DoubleSide,
  });
  const vellum = new T.MeshPhongMaterial({
    map: paper,
    side: T.DoubleSide,
    emissive: 0xa57641,
    specular: 0xc39950,
  });
  const pivots = [];
  const leather = paint(0x361c14, 36);
  for (const side of [-1, 1]) {
    const hinge = group(root);
    pivots.push([hinge, side]);
    binding(hinge, jacket, side);
    const board = new T.BoxGeometry(1, 170, 7, 16, 8, 1);
    const xyz = board.attributes.position;
    for (let i = 0; i < xyz.count; i++)
      xyz.setX(
        i,
        side * (6 + (xyz.getX(i) + 0.5) * (117 + (xyz.getY(i) * 52) / 170)),
      );
    board.computeVertexNormals();
    mesh(hinge, board, leather);
    for (const y of [-85, 85]) {
      const w = y < 0 ? 91 : 143;
      box(hinge, gold, side * (8 + w / 2), y, 2, w, 1.8, 6);
      ball(hinge, gold, side * (7 + w), y, 4, 2);
    }
    const edge = box(hinge, gold, side * 125, 0, 2, 2, 178, 6);
    edge.rotation.z = -side * Math.atan(52 / 170);
    for (let k = 0; k < 11; k++)
      ball(hinge, gold, side * (96 + 5.2 * k), -83 + 16.6 * k, 4, 1.1);
    // Raised brass sun and orbital inlay. Trace the gilt lines above the leather.
    const cx = side * 68;
    for (const r of [4, 17, 34, 39]) {
      const rim = mesh(
        hinge,
        new T.TorusGeometry(r, r === 4 ? 1.25 : 0.42, 6, 72),
        gold,
        cx,
        -3,
        6.3,
      );
      rim.scale.y = 1.35;
    }
    ball(hinge, gold, cx, -3, 6, 3.1);
    for (let n = 0; n < 12; n++) {
      const a = (n * pi) / 6;
      if (side < 0) {
        const ray = box(
          hinge,
          gold,
          cx + 16 * Math.cos(a),
          -3 + 20 * Math.sin(a),
          6.4,
          n % 3 ? 18 : 29,
          0.58,
          0.67,
        );
        ray.rotation.z = Math.atan2(1.25 * Math.sin(a), Math.cos(a));
      } else if (n < 3) {
        const orbit = mesh(
          hinge,
          new T.TorusGeometry(30, 0.56, 6, 64),
          gold,
          cx,
          -3,
          6.4,
        );
        orbit.scale.y = 0.38;
        orbit.rotation.z = (n * pi) / 3;
      }
      ball(
        hinge,
        gold,
        cx + 34 * Math.cos(a),
        -3 + 46 * Math.sin(a),
        6.5,
        0.98,
      );
    }
    batch(hinge);
  }
  binding(root, jacket, 0);
  tube(root, leather, 0, 0, -1, 11, 170);
  for (const y of [-84, -77, -49, 45, 75, 84])
    tube(root, gold, 0, y, -1, 11.5, 1.7);
  aura(root, 0, 94, 7, 145, 0xffcf67, 0.42);
  const turn = leaves(root, vellum);
  const floating = Array.from({ length: 18 }, (_, i) => {
    const w = 23 + ((i * 13) % 28);
    return leaf(view.scene, vellum, w, w * 1.32);
  });
  aura(root, 0, 86, 0, 270, 0xffae36, 0.43);
  aura(root, 0, -76, 52, 110, 0xff9c24, 0.41);
  const fire = new T.PointLight(0xffbf63, 9200, 460);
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
      1.04 + 0.032 * Math.sin(0.84 * t) - zoom * 0.61,
      0.042 * Math.sin(0.72 * t) + 1.3 * (1 - open),
      0.035 * Math.cos(0.94 * t) - 0.3 * (1 - open),
    );
    for (const [pivot, s] of pivots) {
      pivot.rotation.y = s * (0.35 + 0.012 * Math.cos(t) + 1.08 * (1 - open));
    }
    turn(enter ? t * 1.5 : t, open);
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
export default function Pages({ motion, enter = false, covers = [] }) {
  const ref = useRef();
  const signature = JSON.stringify(covers.slice(0, 12));
  useEffect(() => {
    const el = ref.current;
    let resolution = Math.min(
      1.55,
      Math.max(0.8, (el.clientWidth * devicePixelRatio) / 1120),
    );
    const view = stage(el, 1120, 600, resolution);
    if (!view) {
      el.style.background = "center/cover url(" + fallback + ")";
      return;
    }
    const render = volume(view),
      start = performance.now();
    const strip = enter
      ? null
      : ribbon(view.scene, JSON.parse(signature), () => {
          if (!motion) view.draw();
        });
    const flight = enter ? null : flyingBooks(view.scene);
    let frame,
      previous = 0,
      slow = 0;
    function update(now) {
      if (motion && previous && !document.hidden) {
        slow = now - previous > 39 ? slow + 1 : Math.max(0, slow - 1);
        if (slow > 8 && resolution > 0.85) {
          resolution = Math.max(0.85, resolution * 0.82);
          view.resize(resolution);
          slow = 0;
        }
      }
      previous = now;
      const t = Math.max(0, (now - start) / 1000);
      render(motion ? t : 0, enter);
      strip?.draw(motion ? t : 0);
      flight?.(motion ? t : 0);
      view.draw();
      if (motion || t < 4) frame = requestAnimationFrame(update);
    }
    update(start);
    return () => {
      cancelAnimationFrame(frame);
      strip?.dispose();
      view.dispose();
    };
  }, [motion, enter, signature]);
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      className={enter ? "bookEntry" : "magicBook"}
    />
  );
}
