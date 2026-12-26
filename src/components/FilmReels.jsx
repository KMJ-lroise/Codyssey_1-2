import { useRef, useEffect } from "react";
import { T, stage, mesh, group, hoop, tube, batch, tau } from "../lib/stage";

function reel(scene, x, y, r, lean) {
  const mount = group(scene, x, y, 0);
  mount.rotation.set(lean, r > 90 ? -0.57 : -0.68, -0.045, "ZXY");
  const wheel = group(mount);
  const brass = new T.MeshPhongMaterial({
    color: 0xb37944,
    emissive: 0x281404,
    specular: 0xffe6c0,
    shininess: 36,
  });
  const lip = new T.MeshPhongMaterial({
    color: 0xffd699,
    specular: 0xfff8de,
    shininess: 35,
  });
  const shadow = new T.MeshPhongMaterial({
    color: 0x271612,
    specular: 0x968178,
  });
  const film = new T.MeshPhongMaterial({
    color: 0x10141e,
    specular: 0x454359,
    shininess: 55,
  });
  const winding = new T.MeshPhongMaterial({
    color: 0x282936,
    specular: 0x555969,
    shininess: 16,
  });
  const shape = new T.Shape();
  shape.absarc(0, 0, r, 0, tau, false);
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    const point = (d, angle) =>
      new T.Vector2(r * d * Math.cos(a + angle), r * d * Math.sin(a + angle));
    const path = new T.Path();
    path.moveTo(...point(0.35, -0.22));
    path.quadraticCurveTo(...point(0.25, 0), ...point(0.35, 0.22));
    path.lineTo(...point(0.735, 0.398));
    path.quadraticCurveTo(...point(0.86, 0.447), ...point(0.88, 0.292));
    path.quadraticCurveTo(...point(0.96, 0), ...point(0.88, -0.292));
    path.quadraticCurveTo(...point(0.86, -0.447), ...point(0.735, -0.398));
    path.closePath();
    shape.holes.push(path);
  }
  const face = new T.ExtrudeGeometry(shape, {
    depth: 3,
    bevelEnabled: true,
    bevelThickness: 1.25,
    bevelSize: 1.3,
    bevelSegments: 3,
    curveSegments: 32,
  });
  const satin = brass.clone();
  satin.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 metalUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nmetalUV=position.xy;",
      );
    shader.fragmentShader =
      "varying vec2 metalUV;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      float phi=atan(metalUV.y,metalUV.x);
      float grain=fract(sin(dot(floor(metalUV*1.4),vec2(12.98,78.233)))*43758.);
      float brushing=.06*sin(5.2*length(metalUV))+.11*grain;
      diffuseColor.rgb*=.82+brushing+.19*cos(2.*phi)+.36*pow(abs(cos(phi+.63)),12.);
    `,
      );
  };
  mesh(wheel, face, [satin, lip], 0, 0, 0);
  tube(wheel, film, 0, 0, -19, r * 0.985, 30, "z");
  tube(wheel, shadow, 0, 0, -34, r, 3, "z");
  hoop(wheel, lip, r, 1.8, 0, 0, -35);
  hoop(wheel, brass, r, 2.5, 0, 0, -32);
  for (const hole of shape.holes) {
    const points = hole.getPoints(28).map((v) => new T.Vector3(v.x, v.y, 3.2));
    points.pop();
    const edge = new T.CatmullRomCurve3(points, true);
    mesh(wheel, new T.TubeGeometry(edge, 116, 1.58, 8, true), shadow);
    mesh(wheel, new T.TubeGeometry(edge, 116, 0.85, 8, true), lip, 0, 0, 1.31);
  }
  for (let j = 1; j < 21; j++)
    hoop(
      wheel,
      j % 3 ? film : winding,
      r * (0.29 + 0.032 * j),
      0.8,
      0,
      0,
      -3.6,
    );
  for (const [radius, z, mat] of [
    [1, 3, lip],
    [0.965, 4, shadow],
    [0.24, 4, lip],
    [0.17, 5, shadow],
    [0.945, 4, brass],
    [0.205, 5, brass],
    [0.19, 6, lip],
  ])
    hoop(wheel, mat, r * radius, 1.65, 0, 0, z);
  for (let i = 0; i < 6; i++) {
    const a = (tau * (i + 0.5)) / 6;
    for (const d of [0.29, 0.875]) {
      const x = r * d * Math.cos(a),
        y = r * d * Math.sin(a);
      hoop(wheel, lip, 2.35, 0.66, x, y, 4.8);
      tube(wheel, brass, x, y, 5.5, 1.45, 1.65, "z");
    }
    for (const d of [0.29, 0.875])
      tube(
        wheel,
        shadow,
        r * d * Math.cos(a),
        r * d * Math.sin(a),
        4.4,
        1.6,
        1,
        "z",
      );
  }
  tube(wheel, brass, 0, 0, 5, r * 0.145, 8, "z");
  tube(mount, shadow, 0, 0, 11, r * 0.087, 6, "z");
  hoop(mount, lip, r * 0.092, 1.5, 0, 0, 14);
  tube(mount, brass, 0, 0, 15, r * 0.052, 3, "z");
  hoop(mount, lip, r * 0.125, 1.45, 0, 0, 10);
  const bracket = group(mount, r > 90 ? -20 : 9, -r * 0.98, 9);
  bracket.rotation.z = r > 90 ? -0.21 : 0.17;
  mesh(bracket, new T.BoxGeometry(13, 33, 4), brass);
  mesh(bracket, new T.BoxGeometry(9, 31, 4), shadow, 0, 0, 0.8);
  tube(bracket, brass, 0, 10, 0, 7, 7, "z");
  hoop(bracket, lip, 5, 0.95, 0, 10, 4);
  tube(bracket, shadow, 0, 10, 4, 3, 2, "z");
  batch(wheel);
  return wheel;
}
export default function FilmReels({ motion }) {
  const ref = useRef();
  useEffect(() => {
    if (!motion) return;
    const c = ref.current,
      room = c.closest(".scenery"),
      hot = room.querySelector(".writeHot");
    const view = stage(c, 420, 306, 2);
    if (!view) return;
    const wheels = [
      reel(view.scene, -125, -57, 79, -0.16),
      reel(view.scene, 46, 14, 113, -0.31),
    ];
    let speed = 0,
      raf,
      last = 0,
      angle = 0,
      active = false;
    function draw(now) {
      const dt = Math.min(0.06, (now - last) / 1000);
      last = now;
      speed += ((active ? 1 : 0) - speed) * (1 - Math.exp(-dt * 5));
      angle += speed * dt;
      wheels[0].rotation.z = -angle * 2.18;
      wheels[1].rotation.z = -angle * 1.55;
      view.draw();
      raf = active || speed > 0.005 ? requestAnimationFrame(draw) : 0;
    }
    function sync() {
      active = hot.matches(":hover,:focus-visible");
      c.style.opacity = active ? 1 : 0;
      if (!raf) draw(performance.now());
    }
    const events = ["pointerenter", "pointerleave", "focus", "blur"];
    events.forEach((e) => hot.addEventListener(e, sync));
    sync();
    return () => {
      events.forEach((e) => hot.removeEventListener(e, sync));
      cancelAnimationFrame(raf);
      for (const wheel of wheels)
        for (const part of wheel.children)
          if (Array.isArray(part.material)) part.material[0].dispose();
      view.dispose();
    };
  }, [motion]);
  return <canvas className="reelPair" ref={ref} aria-hidden="true" />;
}
