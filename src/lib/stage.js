import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export { T };
export const tau = Math.PI * 2;
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const object = new T.Mesh(geometry, material);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
export function group(parent, x = 0, y = 0, z = 0) {
  const object = new T.Group();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
export function paint(color, shine = 45, specular = 0x665448) {
  return new T.MeshPhongMaterial({ color, shininess: shine, specular });
}
export function light(color) {
  return new T.MeshBasicMaterial({ color });
}
export function box(p, m, x, y, z, w, h, d) {
  return mesh(p, new T.BoxGeometry(w, h, d), m, x, y, z);
}
export function tube(p, m, x, y, z, r, h, axis = "y", top = r) {
  const o = mesh(p, new T.CylinderGeometry(top, r, h, 32), m, x, y, z);
  if (axis === "x") o.rotation.z = -Math.PI / 2;
  if (axis === "z") o.rotation.x = Math.PI / 2;
  return o;
}
export function hoop(p, m, r, t, x = 0, y = 0, z = 0, segments = 80) {
  return mesh(p, new T.TorusGeometry(r, t, 10, segments), m, x, y, z);
}
export function ball(p, m, x, y, z, r) {
  return mesh(p, new T.SphereGeometry(r, 32, 20), m, x, y, z);
}
// Batch rigid parts with the same finish without combining independently moving wheels.
export function batch(parent) {
  const sets = new Map();
  for (const obj of parent.children.filter((o) => o.isMesh)) {
    if (!sets.has(obj.material)) sets.set(obj.material, []);
    sets.get(obj.material).push(obj);
  }
  for (const [mat, objects] of sets) {
    if (objects.length < 2) continue;
    const geometry = mergeGeometries(
      objects.map((o) => {
        o.updateMatrix();
        return o.geometry.applyMatrix4(o.matrix);
      }),
    );
    if (!geometry) continue;
    for (const o of objects) {
      parent.remove(o);
      o.geometry.dispose();
    }
    mesh(parent, geometry, mat);
  }
}
export function aura(p, x, y, z, size, color, opacity = 0.75) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const brush = c.getContext("2d"),
    g = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  [
    [0, 1],
    [0.12, 0.77],
    [0.35, 0.28],
    [0.65, 0.07],
    [1, 0],
  ].forEach(([at, a]) => g.addColorStop(at, "rgba(255,255,255," + a + ")"));
  brush.fillStyle = g;
  brush.fillRect(0, 0, 128, 128);
  const o = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(c),
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  o.position.set(x, y, z);
  o.scale.set(size, size, 1);
  p.add(o);
  return o;
}
export function stage(canvas, w, h, res = 1) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
  });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  renderer.localClippingEnabled = true;
  renderer.setSize(Math.round(w * res), Math.round(h * res), false);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, 4000);
  camera.position.z = 1500;
  scene.add(new T.HemisphereLight(0xfff3df, 0x9c84ba, 1.18));
  for (const [x, y, z, color, power] of [
    [-4, 8, 6, 0xffe4a6, 2.05],
    [4, 3, -4, 0xffc877, 3.2],
    [6, 1, 4, 0xa6c9ff, 1.2],
  ]) {
    const l = new T.DirectionalLight(color, power);
    l.position.set(x, y, z);
    scene.add(l);
  }
  return {
    scene,
    resize: (factor) =>
      renderer.setSize(Math.round(w * factor), Math.round(h * factor), false),
    draw: () => renderer.render(scene, camera),
    dispose() {
      disposeScene(scene);
      renderer.dispose();
    },
  };
}

// Meshes can share materials and textures, including across face and bevel groups.
export function disposeScene(scene) {
  const assets = new Set();
  scene.traverse(({ geometry, material }) => {
    if (geometry) assets.add(geometry);
    if (!material) return;
    for (const m of Array.isArray(material) ? material : [material]) {
      if (!m || assets.has(m)) continue;
      assets.add(m);
      for (const tex of Object.values(m)) if (tex?.isTexture) assets.add(tex);
    }
  });
  for (const asset of assets) asset.dispose();
}
