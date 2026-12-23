import { useEffect, useRef } from "react";
import { T, stage, group, box, paint, mesh, aura } from "../lib/stage";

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
    gold = paint(0xffbc48, 33, 0xffefa4),
    edge = paint(0xffda8a);
  const paper = texture(parchment);
  const jacket = new T.MeshBasicMaterial({
    map: texture(fallback),
    side: T.DoubleSide,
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
    const x = s * 54;
    binding(pivot, jacket, s);
    for (let j = 0; j < 12; j++) {
      const span = 147 - j * 0.66;
      box(
        pivot,
        j % 3 ? edge : gold,
        (s * span) / 2,
        84,
        -j * 1.35,
        span,
        2,
        1.4,
      );
    }
    for (let n = 0; n < 5; n++) {
      const page = leaf(pivot, vellum, 99, 143);
      page.shape.position.set(x, 8 + n * 4, -21 - n * 4);
      page.shape.rotation.x = -0.09 - n * 0.03;
      page.bend(n, 4 + n * 2.5);
    }
  }
  binding(root, jacket, 0);
  aura(root, 0, 94, 7, 145, 0xffcf67, 0.42);
  for (let j = 0; j < 8; j++) {
    const turn = group(root, 0, 2, -16);
    const page = leaf(turn, vellum, 98, 146);
    page.shape.position.x = 49;
    sheets.push({ turn, page, j });
  }
  const floating = Array.from({ length: 18 }, (_, i) => {
    const w = 23 + ((i * 13) % 28);
    return leaf(view.scene, vellum, w, w * 1.32);
  });
  aura(root, 0, 86, 0, 270, 0xffae36, 0.43);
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
      0.91 + 0.042 * Math.sin(0.84 * t) - zoom * 0.61,
      0.12 * Math.sin(0.72 * t) + 1.3 * (1 - open),
      0.035 * Math.cos(0.94 * t) - 0.3 * (1 - open),
    );
    for (const [pivot, s] of pivots) {
      pivot.rotation.y = s * (0.35 + 0.02 * Math.cos(t) + 1.08 * (1 - open));
    }
    for (const { turn, page, j } of sheets) {
      const angle =
        enter && !settle
          ? ease((t - 0.6 - j * 0.112) / 0.64)
          : 0.5 + 0.43 * Math.cos((j * pi) / 7 + 0.16 * Math.sin(t * 0.84 + j));
      turn.rotation.y = 0.46 + angle * (pi - 0.92);
      turn.rotation.z = 0.15 * Math.cos(angle * pi);
      turn.rotation.x = -0.04;
      page.shape.scale.x = 0.96 + 0.26 * Math.sin(angle * pi);
      page.bend(t * 1.6 + j, 19 + 23 * Math.sin(angle * pi));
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
    const view = stage(el, 1120, 540, enter ? 1.55 : 1.7);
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
