import { group, tube, T, ball, hoop, aura, mesh, batch, tau } from "./stage";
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
  c.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 48; i++) {
    const x = 4096 * (i / 48);
    const glow = c.createLinearGradient(x, 0, x + 85, 0);
    glow.addColorStop(0, "#10061766");
    glow.addColorStop(0.5, "#ffd5a21a");
    glow.addColorStop(1, "#150f2133");
    c.fillStyle = glow;
    c.fillRect(x, 0, 86, 96);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshPhongMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.49,
    specularMap: map,
    side: T.DoubleSide,
    emissiveMap: map,
    emissive: 0x895331,
    color: 0xe8cec3,
    shininess: 64,
    specular: 0xfdd7b1,
  });
}
// Reflections from a cool sky, warm floor and narrow white light sources.
function polished(bright) {
  return new T.ShaderMaterial({
    uniforms: { gain: { value: bright ? 1.25 : 0.71 } },
    vertexShader: `varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 uniform float gain;varying vec3 n;
 void main(){
 vec3 r=reflect(vec3(0.,0.,-1.),normalize(n));
 float light=.5+.5*r.y;
 vec3 brass=mix(vec3(.16,.055,.026),vec3(.84,.49,.19),light);
 brass=mix(brass,vec3(.18,.09,.07),smoothstep(.67,.91,light));
 float shine=pow(max(0.,1.-abs(r.y-.43)),13.)+.84*pow(max(0.,1.-abs(r.y+.67)),10.)+.67*pow(abs(r.x),17.);
 gl_FragColor=vec4(brass*gain+shine*vec3(1.,.87,.62),1.);
 }`,
  });
}

function sunMaterial() {
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 768;
  const b = c.getContext("2d"),
    g = b.createLinearGradient(0, 0, 0, 768);
  ["#151634", "#674364", "#753d38", "#a04717", "#ffb03b", "#ffefc3"].forEach(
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
  // Lines and bright intersections on the globe rotate with the crystal.
  b.shadowBlur = 7;
  b.strokeStyle = "#ffcb78";
  b.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const x = i * 128;
    for (const dir of [-1, 1]) {
      b.beginPath();
      b.moveTo(x - 83, 389 - dir * 109);
      b.lineTo(x + 83, 389 + dir * 109);
      b.stroke();
    }
    b.fillStyle = "#fff9cf";
    b.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k * tau) / 16,
        r = k % 2 ? 5 : k % 4 ? 15 : 34;
      b.lineTo(x + Math.cos(a) * r, 389 + Math.sin(a) * r);
    }
    b.fill();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshPhongMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffefde,
    color: 0x544344,
    shininess: 80,
    specular: 0x70584d,
  });
}
export function instrument(scene, inside) {
  const root = group(scene, inside ? 22 : 0, inside ? 338 : 0, 0);
  if (inside) root.scale.setScalar(1.47);
  const gold = polished(false),
    bright = polished(true),
    scale = scaleMaterial();
  const core = group(root, 0, 2, 8);
  ball(core, sunMaterial(), 0, 0, 0, 35);
  hoop(core, bright, 35.3, 0.54);
  const ray = new T.MeshBasicMaterial({
    color: 0xffeda1,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  for (const [x, y, len] of [
    [0, 0, 12],
    [-16, -6, 6],
    [14, 8, 5],
    [6, -16, 4],
  ]) {
    const z = Math.sqrt(35 * 35 - x * x - y * y) + 0.85;
    const points = [];
    for (let n = 0; n < 16; n++) {
      const a = (tau * n) / 16,
        l = n % 2 ? 0.095 * len : n % 4 ? 0.52 * len : len;
      points.push(new T.Vector2(Math.cos(a) * l, Math.sin(a) * l));
    }
    mesh(core, new T.ShapeGeometry(new T.Shape(points)), ray, x, y, z);
    aura(core, x, y, z + 0.5, len * 2.8, 0xff9b28, 0.86);
  }
  aura(core, 0, -22, 36, 60, 0xff9731, 0.25);
  aura(root, 0, -23, -41, 136, 0xff8626, 0.4);
  if (!inside) {
    tube(root, gold, 0, -115, 0, 19, 21, "y", 12);
    for (const y of [-108, -119, -123, -125])
      tube(root, bright, 0, y, 0, y < -118 ? 22 : 16, 2);
    tube(root, gold, 0, -88, 0, 4, 39, "y", 2);
    for (const y of [-77, -86, -97, -101]) tube(root, bright, 0, y, 0, 7, 2);
    ball(root, bright, 0, -80, 0, 6);
    tube(root, gold, 0, -99, 0, 14, 13, "y", 8);
    for (const y of [-92, -100, -105]) tube(root, bright, 0, y, 0, 16, 2);
    tube(root, bright, 0, -60, 0, 1.5, 53);
    ball(root, bright, 0, -68, 0, 6);
  }
  const gleams = [];
  const rings = [
    [128, 1.277, 0.205, -0.19, 10.8],
    [91, 0.79, 1.1, 0.16, 6.3],
    [78, 0.94, 0.46, -0.24, 2.2],
    [110, 1.14, -0.29, 0.18, 3.8],
    [65, 0.78, -0.74, 0.32, 1.9],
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
      hoop(band, bright, r, i < 2 ? 1.22 : 0.55, 0, 0, (s * w) / 2, 160);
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
    if (i < 3) gleam(band, -r, 0, w * 0.6, 24);
    return (t) => {
      frame.rotation.z = angle + 0.16 * Math.sin(speed * t);
      band.rotation.z = t * speed + i * 1.8;
    };
  });
  const axis = new T.Vector3(0.56, -0.89, 0.12).normalize();
  const rims = [];

  function gleam(parent, x, y, z, r) {
    const light = aura(parent, x, y, z, r, 0xffb646, 0.7);
    const point = aura(parent, x, y, z, r * 0.32, 0xfff6d2, 0.9);
    gleams.push([light, point]);
  }

  for (const [x, y] of [
    [-80, 18],
    [81, -12],
    [-23, -58],
  ])
    gleam(root, x, y, 105, 22);

  if (inside) {
    // Elliptical housing, with its own physically rotating engraved bezel.

    for (const x of [-322, 305]) {
      const end = group(scene, x, -115, -220);
      tube(end, gold, 0, -19, 0, 6, 19);
      hoop(end, bright, 29, 2.3);
      hoop(end, gold, 24, 1.1);
      ball(end, bright, 0, 0, 0, 11);
      aura(end, 0, 0, 12, 66, 0xffb253, 0.78);
    }
    for (const outer of [true, false]) {
      const carrier = group(scene, 0, 87, outer ? -280 : -250);
      carrier.scale.set(outer ? 0.984 : 0.929, outer ? 0.553 : 0.529, 1);
      const rim = group(carrier);
      rims.push(rim);
      const metal = scaleMaterial();
      metal.map.wrapS = T.RepeatWrapping;
      metal.map.repeat.x = 3;
      const strip = new T.RingGeometry(
        outer ? 516 : 519,
        outer ? 534 : 531,
        384,
        1,
      );
      const uv = strip.attributes.uv;
      for (let j = 0; j < uv.count; j++)
        uv.setXY(j, (j % 385) / 384, Math.floor(j / 385));
      mesh(rim, strip, metal);
      for (const r of outer ? [515, 518, 532, 535] : [518, 521, 529, 532])
        hoop(rim, r === 515 || r === 535 ? gold : bright, r, 2, 0, 0, 2, 384);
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
      const cut = new T.Plane(new T.Vector3(0, 1, 0), 168);
      batch(rim);
      rim.traverse((o) => {
        if (o.material) {
          if (o.material.isShaderMaterial) {
            o.material = new T.MeshPhongMaterial({
              color: 0x995528,
              specular: 0xffedce,
              shininess: 42,
              emissive: 0x774324,
            });
          }
          o.material.clippingPlanes = [cut];
        }
      });
    }
  }
  if (inside) {
    // Depth only silhouettes put the two engraved arcs behind the raised plinths.
    const occluder = new T.MeshBasicMaterial({
      colorWrite: false,
      side: T.DoubleSide,
    });
    function silhouette(points) {
      const shape = new T.Shape(
        points.map(([x, y]) => new T.Vector2(x - 793, 496 - y)),
      );
      mesh(scene, new T.ShapeGeometry(shape), occluder, 0, 0, 50).renderOrder =
        -5;
    }
    // The anchor bases taper inward. Their lamps and feet project past the shaft.
    for (const [x, sign] of [
      [471, 1],
      [1097, -1],
    ]) {
      silhouette(
        [
          [-46, 626],
          [-2, 623],
          [44, 626],
          [42, 634],
          [39, 636],
          [40, 655],
          [53, 660],
          [55, 679],
          [-61, 679],
          [-59, 660],
          [-42, 656],
          [-40, 636],
          [-46, 632],
        ].map(([dx, y]) => [x + sign * dx, y]),
      );
    }
    for (const x of [538, 1040]) {
      silhouette(
        [
          [-2, 608],
          [3, 608],
          [8, 618],
          [4, 629],
          [12, 632],
          [12, 638],
          [6, 640],
          [7, 665],
          [16, 669],
          [16, 683],
          [-16, 683],
          [-16, 669],
          [-7, 665],
          [-6, 640],
          [-12, 638],
          [-12, 632],
          [-4, 629],
          [-8, 618],
        ].map(([dx, y]) => [x + dx, y]),
      );
    }
    silhouette([
      [0, 642],
      [458, 642],
      [551, 654],
      [615, 660],
      [977, 660],
      [1040, 654],
      [1132, 642],
      [1586, 642],
      [1586, 992],
      [0, 992],
    ]);
    for (const a of [0.43, 1.04, 2.31, 2.85, 3.5, 5.81])
      gleam(scene, 516 * Math.cos(a), 87 + 290 * Math.sin(a), -200, 58);
  }
  return (t) => {
    gleams.forEach(([light, point], i) => {
      const v =
        0.13 +
        0.83 *
          Math.pow(0.5 + 0.5 * Math.cos(t * (1.25 + 0.06 * i) + i * 2.2), 5);
      light.material.opacity = v;
      point.material.opacity = Math.min(1, v * 1.45);
    });
    core.quaternion.setFromAxisAngle(axis, t * 0.135);
    rings.forEach((fn) => fn(t));
    rims.forEach((rim, i) => (rim.rotation.z = t * (i ? 0.091 : -0.067)));
  };
}
