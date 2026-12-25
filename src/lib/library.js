import { progress, leafCount } from "./turn";
import art from "../reviews.webp";
import tooling from "../leather.webp";
import { T, group, box, tube, paint, batch, mesh } from "./stage";
import { store } from "./store";
// One continuous strip of perforated acetate. Each frame spans a curved stretch.
export function ribbon(scene, covers, refresh) {
  const count = 12,
    canvas = document.createElement("canvas");
  canvas.width = 3072;
  canvas.height = 224;
  const pen = canvas.getContext("2d"),
    map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const foil = pen.createLinearGradient(0, 0, 0, 224);
  ["#ffdb82", "#2c1820", "#0c0b17", "#25131a", "#ffe5a6"].forEach((s, i) =>
    foil.addColorStop(i / 4, s),
  );
  pen.fillStyle = foil;
  pen.fillRect(0, 0, 3072, 224);
  let dead = false;
  for (let i = 0; i < count; i++) {
    const x = i * 256;
    for (let j = 0; j < 8; j++)
      for (const y of [9, 201]) {
        pen.fillStyle = "#130b0d";
        pen.fillRect(x + j * 32 + 3, y - 2, 23, 18);
        pen.fillStyle = "#ffe1a5";
        pen.fillRect(x + j * 32 + 5, y, 19, 13);
      }
    pen.strokeStyle = "#ffca74";
    pen.strokeRect(x + 6, 29, 244, 166);
    const bg = pen.createRadialGradient(x + 110, 108, 5, x + 116, 106, 145);
    bg.addColorStop(0, ["#814631", "#4d426f", "#314575"][i % 3]);
    bg.addColorStop(1, "#100f21");
    pen.fillStyle = bg;
    pen.fillRect(x + 7, 30, 242, 164);
    pen.fillStyle = "#fff2c5";
    for (let j = 0; j < 57; j++)
      pen.fillRect(
        x + 10 + (((i + 1) * 53 + j * 73) % 234),
        33 + ((i * 37 + j * 29) % 154),
        j % 6 === 0 ? 3 : 1,
        1.8,
      );
    pen.font = "44px serif";
    pen.fillText(["✧", "☾", "✴"][i % 3], x + 101, 128);
  }
  const slots = Math.min(count, covers.length);
  // Only the inner pictures are sampled. Sprockets, rails and acetate use
  // independent geometry and materials, never the shelves outside the frame.
  if (!slots) {
    const still = new Image();
    still.onload = () => {
      if (dead) return;
      const scenes = [
        [1046, 388, 1160, 357, 448, 428],
        [1189, 363, 1276, 388, 431, 455],
        [1299, 399, 1367, 418, 460, 474],
        [1385, 424, 1451, 428, 477, 476],
        [1467, 428, 1512, 412, 469, 454],
        [949, 448, 1016, 399, 499, 448],
      ];
      for (let n = 0; n < count; n++) {
        const [x, y, x2, y2, b, b2] = scenes[(n + 10) % scenes.length];
        for (let j = 0; j < 242; j++) {
          const f = j / 242,
            top = y + (y2 - y) * f;
          pen.drawImage(
            still,
            x + (x2 - x) * f,
            top,
            1,
            b + (b2 - b) * f - top,
            256 * n + j + 7,
            30,
            1,
            164,
          );
        }
      }
      map.needsUpdate = true;
      refresh();
    };
    still.src = art;
  }
  for (let n = 0; n < slots; n++)
    (async () => {
      let url;
      try {
        url = await store.resolve(covers[n]);
        if (!url || dead) return;
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = url;
        await img.decode();
        if (dead) return;
        const w = Math.min(img.width, (img.height * 242) / 164),
          h = (w * 164) / 242;
        for (let i = n; i < count; i += slots)
          pen.drawImage(
            img,
            (img.width - w) / 2,
            (img.height - h) / 2,
            w,
            h,
            i * 256 + 7,
            30,
            242,
            164,
          );
        map.needsUpdate = true;
        refresh();
      } catch {
      } finally {
        if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
      }
    })();
  const geo = new T.PlaneGeometry(1, 1, 240, 3),
    mat = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  const shine = new T.MeshBasicMaterial({
    color: 0xffb341,
    transparent: true,
    opacity: 0.14,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const fringe = geo.clone();
  mesh(scene, fringe, shine).frustumCulled = false;
  const strip = mesh(scene, geo, mat);
  strip.frustumCulled = false;
  const { position, uv } = geo.attributes;
  const tracks = [-1, 1].flatMap((sign) =>
    [0.65, 3.5, 8].map((radius, k) => {
      const shape = new T.PlaneGeometry(1, 1, 240, 1);
      const m = new T.MeshBasicMaterial({
        color: k === 0 ? 0xffdc84 : 0xff9f31,
        side: T.DoubleSide,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
      });
      mesh(scene, shape, m).frustumCulled = false;
      return { sign, radius, k, m, pos: shape.attributes.position };
    }),
  );
  const points = [
    [98, 9, -95, 16],
    [183, 32, -80, 24],
    [258, 91, -65, 33],
    [330, 109, -50, 36],
    [442, 86, -62, 31],
    [498, 94, -81, 23],
    [526, 124, -115, 17],
    [499, 150, -136, 14],
    [421, 164, -168, 12],
    [447, 183, -192, 10],
    [531, 196, -220, 9],
    [505, 219, -243, 7],
    [442, 207, -254, 5],
  ];
  const curve = new T.CatmullRomCurve3(
    points.map(([x, y, z]) => new T.Vector3(x, y, z)),
  );
  const samples = Array.from({ length: 241 }, (_, i) =>
    curve.getPoint(i / 240),
  );
  return {
    dispose() {
      dead = true;
    },
    draw(t) {
      for (let i = 0; i <= 240; i++) {
        const { x, y, z } = samples[i],
          u = i / 240,
          k = Math.min(11, Math.floor(u * 12)),
          f = u * 12 - k;
        const h = points[k][3] * (1 - f) + points[k + 1][3] * f;
        const phase = t * 0.61 - u * 9,
          tilt = 0.28 * Math.cos(phase);
        for (let j = 0; j < 4; j++) {
          const idx = j * 241 + i,
            dh = (uv.getY(idx) * 2 - 1) * h;
          position.setXYZ(
            idx,
            x + Math.sin(phase) * 10 + dh * tilt * 0.32,
            y + 12 * Math.sin(phase + 1.6) + dh,
            z + dh * tilt + 9 * Math.sin(phase),
          );
        }
      }
      for (const { sign, radius, k, m, pos } of tracks) {
        for (let j = 0; j <= 240; j++) {
          const idx = sign > 0 ? j : 723 + j;
          for (let row = 0; row < 2; row++)
            pos.setXYZ(
              row * 241 + j,
              position.getX(idx),
              position.getY(idx) + radius * (row ? 1 : -1),
              position.getZ(idx) + 0.5,
            );
        }
        pos.needsUpdate = true;
        m.opacity = [0.86, 0.19, 0.06][k] * (0.83 + 0.17 * Math.sin(t * 1.4));
      }
      const halo = fringe.attributes.position;
      for (let i = 0; i < position.count; i++) {
        halo.setXYZ(
          i,
          position.getX(i),
          position.getY(i) + (uv.getY(i) - 0.5) * 6,
          position.getZ(i) - 1,
        );
      }
      shine.opacity = 0.12 + 0.05 * Math.cos(t * 1.25);
      halo.needsUpdate = true;
      position.needsUpdate = true;
    },
  };
}
export function flyingBooks(scene) {
  const gold = paint(0xe3aa51),
    edges = paint(0xffdb94);
  const leather = new T.TextureLoader().load(tooling);
  leather.colorSpace = T.SRGBColorSpace;
  const embossed = new T.MeshPhongMaterial({
    map: leather,
    bumpMap: leather,
    bumpScale: 0.24,
    specularMap: leather,
  });
  const fleet = [
    [-192, 100],
    [-36, 131],
    [124, 103],
    [240, -8],
    [397, 39],
  ].map(([x, y], i) => {
    const g = group(scene),
      cloth = paint([0x50152b, 0x163357, 0x224539, 0x5e2c1a, 0x341837][i]);
    box(g, edges, 0, 0, 0, 23, 34, 6);
    for (const s of [-1, 1]) {
      box(g, cloth, 0, 0, 4 * s, 25, 36, 1.4);
      if (i === 1) continue;
      if (i % 2 === 0) {
        mesh(
          g,
          new T.PlaneGeometry(24, 35),
          embossed,
          0,
          0,
          s * 4.73,
        ).rotation.y = s < 0 ? Math.PI : 0;
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            box(g, gold, a * 11, b * 16, s * 4.8, 2.2, 2.2, 0.34).rotation.z =
              Math.PI / 4;
        if (i === 0) continue;
      }
      for (const a of [-1, 1]) {
        box(g, gold, a * 10, 0, s * 4.78, 0.5, 32, 0.35);
        box(g, gold, 0, a * 15, s * 4.78, 21, 0.6, 0.35);
      }
      if (i === 3) box(g, gold, 0, 0, s * 4.8, 6, 6, 0.3).rotation.z = 0.785;
    }
    tube(g, cloth, -12, 0, 0, 4.8, 36);
    for (const j of [-16, -10, 10, 16]) tube(g, gold, -12, j, 0, 5, 0.8);
    batch(g);
    return { g, x, y, i };
  });
  return (t) =>
    fleet.forEach(({ g, x, y, i }) => {
      const u = ((t + i * 6.3) % 26) / 10,
        a = Math.sin(Math.min(u, 1) * Math.PI) ** 2;
      g.visible = a > 0.002;
      g.position.set(
        x + Math.cos(i * 4) * 108 * a + Math.sin(u * 6.28) * a * 94,
        y + a * (38 + Math.cos(u * 7) * 42),
        -390 + 320 * a,
      );
      g.rotation.set(a * 0.43, 1.56 + u * Math.PI * 2, a * Math.sin(u * 6 + i));
      g.scale.setScalar(0.32 + a * 0.81);
      g.scale.x *= 0.76 + i * 0.12;
      g.scale.z *= 1.5 - i * 0.18;
    });
}
// Curl each leaf from its bound edge. The page length is preserved along the arc.
export function leaves(root, material) {
  const pages = Array.from({ length: leafCount }, () => {
    const geo = new T.PlaneGeometry(1, 1, 36, 10);
    mesh(root, geo, material).frustumCulled = false;
    return geo;
  });
  return (t, open) => {
    pages.forEach((geo, j) => {
      const turn = progress(t, j);
      if (geo.userData.turn === turn && geo.userData.open === open) return;
      Object.assign(geo.userData, { turn, open });
      const rise = Math.sin(Math.PI * turn),
        dir = 1 - 2 * turn;
      const { position } = geo.attributes;
      for (let row = 0; row <= 10; row++) {
        const v = row / 10,
          step = (135 - 50 * v) / 36;
        let x = 0,
          z = -6 - (turn * j + (1 - turn) * (24 - j)) * 0.38;
        for (let i = 0; i <= 36; i++) {
          const u = i / 36;
          const angle =
            Math.PI * turn +
            dir *
              (0.446 + 0.45 * Math.cos(Math.PI * u) + 0.006 * (12 - j) * dir) +
            rise * (0.79 * Math.cos(3.6 * u + turn * 2) + 0.29 * (v - 0.5));
          if (i) {
            x += step * Math.cos(angle);
            z -= step * Math.sin(angle);
          }
          position.setXYZ(
            row * 37 + i,
            x * open,
            80 - 157 * v + u * rise * 6 * Math.sin(v * 4 + j),
            z - u * (1 - open) * 108,
          );
        }
      }
      position.needsUpdate = true;
      geo.computeVertexNormals();
    });
  };
}
