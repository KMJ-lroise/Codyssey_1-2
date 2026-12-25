import { T, mesh } from "./stage";
// Both the embossed metal relief and leather pigment share these coordinates.
export function binding(parent, side) {
  const c = document.createElement("canvas"),
    w = (c.width = side ? 1024 : 256),
    h = (c.height = 1280);
  const b = c.getContext("2d");
  const leather = b.createRadialGradient(w / 2, 630, 70, w / 2, 620, 760);
  leather.addColorStop(0, "#361e2b");
  leather.addColorStop(1, "#120919");
  b.fillStyle = leather;
  b.fillRect(0, 0, w, h);
  for (let j = 0; j < 23000; j++) {
    b.fillStyle = j % 2 ? "#ffcb6022" : "#00000055";
    b.fillRect((j * 431.7) % w, (j * j * 67.33) % h, 1 + (j % 5), 2);
  }
  const gild = b.createLinearGradient(0, 0, w, h);
  [
    "#aa5615",
    "#fff19a",
    "#ad5512",
    "#ffcb4a",
    "#fff3a1",
    "#ab5711",
    "#ffdb64",
  ].forEach((v, i) => gild.addColorStop(i / 6, v));
  b.strokeStyle = b.fillStyle = gild;
  b.shadowColor = "#ff9420";
  b.shadowBlur = 5;
  function ring(x, y, r, width = 4, ry = r) {
    b.lineWidth = width;
    b.beginPath();
    b.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
    b.stroke();
  }
  function star(x, y, r) {
    b.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        l = i % 2 ? r * 0.25 : r;
      b.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 1.36);
    }
    b.fill();
  }
  for (const m of [16, 31, 62, 75]) {
    b.lineWidth = m === 31 ? 12 : 4;
    b.beginPath();
    b.roundRect(m, m, w - 2 * m, h - 2 * m, 26);
    b.stroke();
  }
  if (side) {
    for (let i = 0; i < 4; i++) {
      b.save();
      b.translate(i % 2 ? w : 0, i > 1 ? h : 0);
      b.scale(i % 2 ? -1 : 1, i > 1 ? -1 : 1);
      for (let j = 0; j < 2; j++) {
        b.save();
        if (j) b.transform(0, 1, 1, 0, 0, 0);
        b.lineWidth = 7;
        b.beginPath();
        b.moveTo(90, 92);
        b.bezierCurveTo(220, 375, 385, 36, 498, 147);
        b.bezierCurveTo(437, 129, 445, 222, 402, 198);
        b.stroke();
        for (let k = 0; k < 7; k++) {
          ring(112 + k * 38, 110 + 48 * Math.sin(k * 0.61), 16 - k, 4, 7);
          star(128 + k * 44, 101, 7);
        }
        b.restore();
      }
      star(148, 174, 40);
      ring(148, 174, 48);
      b.restore();
    }
    b.translate(512, 640);
    for (const r of [311, 335, 362, 369, 401]) ring(0, 0, r, r === 369 ? 8 : 3);
    for (let i = 0; i < 96; i++) {
      b.rotate(Math.PI / 48);
      b.fillRect(352, -2, i % 4 ? 11 : 27, 4);
      if (i % 8 === 0) star(387, 0, 12);
    }
    for (let i = 0; i < 93; i++)
      star(
        285 * Math.sin(i * 3.8) * Math.cos(i),
        285 * Math.cos(i * 3.8) * Math.cos(i),
        (i % 6) + 1,
      );
    if (side < 0) {
      for (let i = 0; i < 32; i++) {
        b.rotate(Math.PI / 16);
        b.beginPath();
        b.moveTo(45, -12);
        b.lineTo(i % 4 ? (i % 2 ? 158 : 236) : 307, 0);
        b.lineTo(45, 12);
        b.fill();
      }
    } else {
      for (let i = 0; i < 3; i++) {
        b.rotate(Math.PI / 3);
        ring(0, 0, 294, 7, 101);
        ring(0, 0, 282, 2, 95);
        ring(294, 0, 15, 9);
      }
      ring(0, 0, 194);
      ring(0, 0, 208, 2);
    }
    ring(0, 0, 52, 11);
    ring(0, 0, 32, 18);
    star(0, 0, 23);
    for (const s of [-1, 1]) {
      star(0, 477 * s, 47);
      ring(0, 477 * s, 62);
    }
  } else {
    for (let y = 130; y < 1240; y += 198) {
      ring(w / 2, y, 82, 8, 68);
      star(w / 2, y, 50);
    }
  }
  const gold = new T.CanvasTexture(c);
  gold.colorSpace = T.SRGBColorSpace;
  gold.anisotropy = 8;
  // Calculate a bevel from the same strokes, so its shadow never slides off the tooling.
  const height = document.createElement("canvas");
  height.width = w;
  height.height = h;
  const hctx = height.getContext("2d");
  hctx.filter = "grayscale(1) contrast(1.6) blur(2px)";
  hctx.drawImage(c, 0, 0);
  const relief = new T.CanvasTexture(height);
  relief.anisotropy = 8;
  const mat = new T.MeshPhongMaterial({
    map: gold,
    emissiveMap: gold,
    emissive: 0x845332,
    specularMap: gold,
    specular: 0xffdc87,
    displacementMap: relief,
    displacementScale: 1.45,
    bumpMap: relief,
    bumpScale: 3.1,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
    #include <map_fragment>
    vec2 stepUV=vec2(${(3 / w).toFixed(6)},-0.00234);
    float bevel=texture2D(map,vMapUv+stepUV).r-texture2D(map,vMapUv-stepUV).r;
    diffuseColor.rgb=diffuseColor.rgb*(1.+.84*bevel)+vec3(.29,.17,.065)*max(0.,bevel);
    `,
    );
  };
  mat.customProgramCacheKey = () => "gilt" + w;
  const geo = new T.PlaneGeometry(1, 1, side ? 196 : 48, 196);
  const { uv, position } = geo.attributes;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i),
      f = side === 1 ? u : 1 - u;
    position.setXYZ(
      i,
      side ? side * (8 + (91 + 52 * v) * f) : 10.8 * (2 * u - 1),
      170 * (v - 0.5),
      side ? 4 + 1.4 * Math.sin(Math.PI * f) : 6 + 7 * Math.sin(Math.PI * u),
    );
  }
  geo.computeVertexNormals();
  mesh(parent, geo, mat);
  return mat;
}
