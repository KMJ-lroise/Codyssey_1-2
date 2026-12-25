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
  const strip = mesh(scene, geo, mat);
  strip.frustumCulled = false;
  const { position, uv } = geo.attributes;
  const points = [
    [114, 6, -95, 24],
    [178, 32, -80, 33],
    [273, 99, -65, 41],
    [346, 114, -50, 39],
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
      position.needsUpdate = true;
    },
  };
}
export function flyingBooks(scene) {
  const gold = paint(0xe3aa51),
    edges = paint(0xffdb94);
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
      for (const a of [-1, 1]) {
        box(g, gold, a * 10, 0, s * 4.78, 0.5, 32, 0.35);
        box(g, gold, 0, a * 15, s * 4.78, 21, 0.6, 0.35);
      }
      box(g, gold, 0, 0, s * 4.8, 6, 6, 0.3).rotation.z = 0.785;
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
    });
}
// Curl each leaf from its bound edge. The page length is preserved along the arc.
export function leaves(root, material) {
  const stock = new T.MeshPhongMaterial({
    color: 0xffe8ae,
    side: T.DoubleSide,
    emissive: 0x583112,
  });
  const blocks = [];
  for (const side of [-1, 1]) {
    const layers = 39,
      steps = 24,
      verts = [],
      colors = [],
      ix = [];
    for (let j = 0; j < layers; j++) {
      const a = j / layers;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps,
          offset = verts.length / 3;
        const x = side * (6 + u * (132 - 6 * a + Math.cos(j * 13) * 0.86)),
          z = -4 - 48 * u - 20 * a - 4 * Math.sin(Math.PI * u) - a * a * u * 7;
        const y = 82 + Math.sin(j * 7) * 0.64;
        for (const [dy, dz, c] of [
          [0, 0, 0.46],
          [0, -0.65, 1],
          [-163 + 5 * a, -0.65, 0.93],
        ]) {
          verts.push(
            x * (dy < 0 ? 0.64 : 1),
            y + dy,
            (z + dz) * (dy < 0 ? 0.78 : 1),
          );
          colors.push(c, c * 0.92, c * 0.76);
        }
        if (i)
          for (let m = 0; m < (j === layers - 1 || j === 0 ? 2 : 1); m++) {
            const b = offset + m;
            ix.push(b - 3, b, b + 1, b - 3, b + 1, b - 2);
          }
      }
    }
    const block = new T.BufferGeometry();
    block.setIndex(ix);
    block.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    block.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    block.computeVertexNormals();
    // Seal the fore edge with a narrow visible cut for each sheet.
    for (let k = 1; k < layers; k++) {
      const b = (k * (steps + 1) + steps) * 3 + 1,
        a = b - 3 * (steps + 1);
      ix.push(a, b, b + 1, a, b + 1, a + 1);
    }
    block.setIndex(ix);
    block.computeVertexNormals();
    const mat = stock.clone();
    mat.vertexColors = true;
    blocks.push(mesh(root, block, mat));
  }
  const pages = Array.from({ length: 14 }, (_, i) => {
    const geo = new T.PlaneGeometry(1, 1, 28, 8);
    const page = mesh(root, geo, i % 4 === 1 ? stock : material);
    page.frustumCulled = false;
    return geo;
  });
  return (t, open) => {
    blocks.forEach((b, i) => (b.rotation.y = (i ? 1 : -1) * (1 - open) * 1.02));
    pages.forEach((geo, j) => {
      const { position, uv } = geo.attributes;
      const cycle = (t * 0.115 + j / 14) % 1;
      const f =
        cycle < 0.5
          ? Math.min(1, cycle * 4.8)
          : 1 - Math.min(1, (cycle - 0.5) * 4.8);
      const turn = f * f * (3 - 2 * f),
        rise = Math.sin(turn * Math.PI);
      const angle = 0.33 + turn * (Math.PI - 0.66) + 0.016 * (j - 7);
      for (let row = 0; row <= 8; row++) {
        let x = 0,
          z = -23 - j * 0.7;
        const v = row / 8;
        for (let i = 0; i <= 28; i++) {
          const u = i / 28,
            idx = row * 29 + i;
          const theta =
            angle +
            (0.5 - turn) * (1.19 - u * 1.92) +
            rise * (0.85 * Math.sin(u * 4 + t * 1.5 + j) + 0.42 * (v - 0.5));
          if (i) {
            x += Math.cos(theta) * 4.95;
            z -= Math.sin(theta) * 4.95;
          }
          position.setXYZ(
            idx,
            x * open * (1 - 0.37 * v),
            81 -
              156 * v +
              u * (4 + rise * 13 * Math.sin(v * 4 + u * 4 + t + j)),
            z * (1 - 0.3 * v) - 4 * u * Math.cos(j) - u * (1 - open) * 112,
          );
        }
      }
      position.needsUpdate = true;
      geo.computeVertexNormals();
    });
  };
}
