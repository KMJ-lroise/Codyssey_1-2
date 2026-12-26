import { binding } from "../lib/binding";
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
function volume(view) {
  const root = group(view.scene),
    gold = paint(0xc68629, 46, 0x986339);
  const paper = texture(parchment);
  const covers = [];
  const vellum = new T.MeshPhongMaterial({
    map: paper,
    side: T.DoubleSide,
    emissive: 0xad8151,
    specular: 0x392815,
  });
  const pivots = [];
  const leather = paint(0x361c14, 36);
  for (const side of [-1, 1]) {
    const hinge = group(root);
    pivots.push([hinge, side]);
    covers.push(binding(hinge, side));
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
    batch(hinge);
  }
  covers.push(binding(root, 0));
  tube(root, leather, 0, 1, -1, 10, 164);
  for (const y of [-79, -73, -49, 45, 75, 82])
    tube(root, gold, 0, y, -1, 11.5, 1.7);
  aura(root, 0, 94, 7, 145, 0xffcf67, 0.13);
  for (const s of [-1, 1]) {
    for (const y of [-72, 0, 76])
      aura(root, s * (110 + y * 0.27), y, -30, 96, 0xffb345, 0.32);
    aura(root, s * 46, -73, 0, 102, 0xffaa31, 0.17);
  }
  const motes = group(root);
  const spirals = [0, 1].map((strand) => {
    const path = Array.from({ length: 361 }, (_, j) => {
      const u = j / 360,
        a = u * pi * 4.6 + strand * 0.48,
        r = 196 - 44 * u + strand * 8;
      return new T.Vector3(
        r * Math.cos(a),
        -114 + 223 * u + strand * 13 + 63 * Math.sin(a),
        59 - 145 * u + 59 * Math.sin(a),
      );
    });
    const orbit = new T.CatmullRomCurve3(path);
    const trails = [
      [0.45, 1],
      [1.6, 0.3],
      [4, 0.105],
      [9, 0.044],
    ].map(([r, alpha]) => {
      const line = mesh(
        motes,
        new T.TubeGeometry(orbit, 360, r, 6, false),
        new T.MeshBasicMaterial({
          color: 0xffbf56,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      return { line, alpha: alpha * (strand ? 0.68 : 1) };
    });
    const tip = aura(motes, 0, 0, 0, 37, 0xffc742, 0.93);
    return { tip, trails, orbit, strand };
  });
  for (const side of [-1, 1])
    for (let i = 0; i < 9; i++)
      aura(root, side * (10 + 16 * i), 84, -5 * i, 70, 0xffbe46, 0.29);
  const turn = leaves(root, vellum);
  const floating = Array.from({ length: 18 }, (_, i) => {
    const w = 23 + ((i * 13) % 28);
    return leaf(view.scene, vellum, w, w * 1.32);
  });
  aura(root, 0, 86, 0, 270, 0xffae36, 0.12);
  aura(root, 0, -76, 52, 110, 0xff9c24, 0.17);
  const fire = new T.PointLight(0xffbf63, 1400, 320);
  fire.position.set(0, 105, 40);
  root.add(fire);
  const lights = [];
  root.traverse((o) => {
    if (o.isSprite) lights.push([o.material, o.material.opacity]);
  });
  return (time, enter) => {
    lights.forEach(
      ([mat, strength], i) =>
        (mat.opacity = Math.min(
          0.96,
          strength *
            (1.12 +
              0.48 * Math.sin(time * (1.25 + (i % 7) * 0.17) + i * 2.71) +
              0.22 * Math.sin(time * 2.1 + i)),
        )),
    );
    fire.intensity = 1650 + 620 * Math.sin(time * 1.48);
    covers.forEach(
      (m) => (m.emissiveIntensity = 1.05 + 0.24 * Math.sin(time * 1.48)),
    );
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
      1.1 + 0.032 * Math.sin(0.84 * t) - zoom * 0.61,
      0.042 * Math.sin(0.72 * t) + 1.3 * (1 - open),
      0.035 * Math.cos(0.94 * t) - 0.3 * (1 - open),
    );
    for (const [pivot, s] of pivots) {
      pivot.rotation.y = s * (0.35 + 0.012 * Math.cos(t) + 1.08 * (1 - open));
    }
    for (const { orbit, tip, trails, strand } of spirals) {
      const phase = ((t + 8 - strand * 0.31) % 8) / 6.1;
      const lead = 1 - Math.pow(1 - clamp(phase / 0.94), 1.32);
      const pulse = ease(phase / 0.14) * ease((1 - phase) / 0.38);
      const start = Math.floor(360 * ease((phase - 0.48) / 0.52));
      const end = Math.ceil(360 * lead);
      for (const { line, alpha } of trails) {
        line.geometry.setDrawRange(start * 36, Math.max(0, end - start) * 36);
        line.material.opacity = pulse * alpha;
      }
      tip.position.copy(orbit.getPointAt(lead));
      tip.material.opacity = 0.89 * pulse * ease((0.94 - phase) / 0.36);
      tip.scale.setScalar(13 + 22 * pulse);
    }
    motes.visible = open > 0.98;
    turn(enter ? t * 1.5 : time, open);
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
      2.4,
      Math.max(1.55, (el.clientWidth * devicePixelRatio) / 1120),
    );
    const view = stage(el, 1120, 600, resolution);
    if (!view) {
      el.classList.add("stillBook");
      el.style.background = "center/100% 100% url(" + fallback + ")";
      return () => {
        el.classList.remove("stillBook");
        el.style.background = "";
      };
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
        if (slow > 8 && resolution > 1.52) {
          resolution = Math.max(1.52, resolution * 0.82);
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
