import { stage, T, mesh, group, ball, tau } from "./stage";
import image from "../manta.webp";
const { sin, cos, abs, sqrt, exp } = Math;
export function ray(canvas) {
  const view = stage(canvas, 1672, 941, 1);
  if (!view) return;
  const body = group(view.scene);
  const texture = new T.TextureLoader().load(image);
  texture.colorSpace = T.SRGBColorSpace;
  const skin = new T.MeshPhongMaterial({
    map: texture,
    emissiveMap: texture,
    emissive: 0x8084bc,
    specular: 0x244470,
    shininess: 30,
    side: T.DoubleSide,
  });
  const ivory = new T.MeshPhongMaterial({
    color: 0xafeaff,
    emissive: 0x477d99,
    side: T.DoubleSide,
  });
  const edge = new T.MeshBasicMaterial({ color: 0x84faff });
  const dark = new T.MeshPhongMaterial({ color: 0x041932, specular: 0xffffff });
  // The pale leading edge follows the moving surface, including its tips.
  skin.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float rim; varying float edgeLight;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nedgeLight=rim;",
      );
    shader.fragmentShader =
      "varying float edgeLight;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        "outgoingLight += vec3(.19,.79,1.)*edgeLight;\n#include <opaque_fragment>",
      );
  };
  const surfaces = [];
  // Spanwise sections with a thick chest, swept leading edge and tapering foil.
  for (const side of [1, -1]) {
    const g = new T.PlaneGeometry(1, 1, 42, 84),
      { position: p, uv } = g.attributes;
    mesh(body, g, side === 1 ? skin : ivory);
    const base = [],
      rim = [];

    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i),
        v = 2 * uv.getY(i) - 1,
        a = abs(v);
      const front = -158 + 231 * a ** 1.65;
      const chord = 336 * (1 - a ** 1.19) ** 0.82;
      const x = front + u * chord;
      const y =
        side *
          (48 * exp(-26 * a * a) + 16 * (1 - a)) *
          sqrt(Math.max(0, sin(Math.PI * u))) *
          (1.23 - 0.63 * u) +
        8 * sin(Math.PI * u) * (1 - a);
      base.push([x, y, v, u]);
      rim.push(
        0.94 * exp(-90 * u) +
          0.54 * exp(-72 * (1 - u)) +
          0.2 * exp(-120 * (a - 0.23) ** 2),
      );
      uv.setXY(
        i,
        0.35 + u * (0.205 - 0.103 * a) + a * 0.202,
        0.36 + a * 0.25 + 0.029 * sin(u * 4),
      );
    }
    g.setAttribute("rim", new T.Float32BufferAttribute(rim, 1));
    surfaces.push({ p, g, base });
  }
  for (const s of [-1, 1]) {
    ball(body, dark, -122, 17, s * 63, 10);
    ball(body, edge, -125, 20, s * 71, 3);
    // Rolled cephalic fins curve inwards at the mouth.
    const lip = new T.CatmullRomCurve3([
      new T.Vector3(-124, -3, s * 54),
      new T.Vector3(-151, -8, s * 44),
      new T.Vector3(-174, -5, s * 40),
      new T.Vector3(-188, 3, s * 45),
    ]);
    const horn = new T.TubeGeometry(lip, 24, 10, 12, false);
    const hp = horn.attributes.position;
    for (let j = 0; j < hp.count; j++) {
      const v = Math.floor(j / 13) / 24;
      const point = lip.getPointAt(v),
        p = new T.Vector3().fromBufferAttribute(hp, j).sub(point);
      p.multiplyScalar(1.2 - v ** 2);
      p.y *= 0.7;
      p.add(point);
      hp.setXYZ(j, p.x, p.y, p.z);
    }
    horn.computeVertexNormals();
    mesh(body, horn, ivory);
    mesh(body, new T.TubeGeometry(lip, 24, 0.9, 6, false), edge, 0, 5, 0);
  }
  const tail = new T.PlaneGeometry(1, 1, 72, 8);
  tail.setAttribute(
    "rim",
    new T.Float32BufferAttribute(
      new Float32Array(tail.attributes.position.count).fill(0.38),
      1,
    ),
  );
  mesh(body, tail, skin);
  const skinUV = tail.attributes.uv;
  for (let i = 0; i < skinUV.count; i++)
    skinUV.setXY(i, 0.46 + (0.12 * (i % 73)) / 72, 0.38);
  return {
    draw(t) {
      const phase = t * 1.37;
      body.position.set(
        1330 - ((t * 85 + 1250) % 2960),
        253 + 18 * sin(0.39 * t) + 10 * cos(phase),
        0,
      );
      body.rotation.set(
        0.18 + 0.08 * sin(0.45 * t),
        0.67 + 0.12 * sin(0.29 * t),
        -0.07 + 0.045 * sin(0.66 * t),
        "ZXY",
      );
      body.scale.setScalar(1.03 + 0.1 * sin(t * 0.32));
      for (const { p, g, base } of surfaces) {
        for (let i = 0; i < p.count; i++) {
          const [x, y, v, u] = base[i],
            a = abs(v),
            bend =
              0.84 * sin(phase - a * 2.8 - (u - 0.5) * (1 - a) * 1.3) +
              0.13 * sin(phase * 2 + v);
          const reach = Math.max(0, a - 0.2);
          p.setXYZ(
            i,
            x,
            y + 155 * reach ** 1.55 * bend,
            v * 404 * (1 - 0.24 * reach * bend * bend),
          );
        }
        p.needsUpdate = true;
        g.computeVertexNormals();
      }
      const p = tail.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = (i % 73) / 72,
          a = (Math.floor(i / 73) * tau) / 8,
          r = 10 * (1 - u) ** 4 + 1;
        p.setXYZ(
          i,
          145 + 545 * u,
          sin(a) * r + u * (50 * sin(phase - 5 * u) - 48),
          cos(a) * r + u * 48 * sin(0.8 * t - 4 * u),
        );
      }
      p.needsUpdate = true;
      tail.computeVertexNormals();
      view.draw();
    },
    dispose: () => view.dispose(),
  };
}
