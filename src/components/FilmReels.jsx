import { useRef, useEffect } from "react";
import { T, stage, mesh, group, hoop, tube, batch, tau } from "../lib/stage";

function reel(scene, x, y, r, lean) {
  const mount = group(scene, x, y, 0);
  mount.rotation.set(0.2, -0.56, lean, "ZXY");
  const wheel = group(mount);
  const brass = new T.MeshPhongMaterial({
    color: 0xb57436,
    emissive: 0x39200f,
    specular: 0xffe6c0,
    shininess: 36,
  });
  const lip = new T.MeshPhongMaterial({
    color: 0xffc881,
    specular: 0xfff8de,
    shininess: 35,
  });
  const shadow = new T.MeshPhongMaterial({
    color: 0x271612,
    specular: 0x968178,
  });
  const film = new T.MeshPhongMaterial({
    color: 0x161723,
    specular: 0x454359,
    shininess: 55,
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
  mesh(wheel, face, [brass, lip], 0, 0, 0);
  tube(wheel, film, 0, 0, -12, r * 0.96, 16, "z");
  for (let j = 1; j < 21; j++)
    hoop(
      wheel,
      j % 3 ? film : shadow,
      r * (0.29 + 0.032 * j),
      0.52,
      0,
      0,
      -3.6,
    );
  for (const [radius, z, mat] of [
    [1, 3, lip],
    [0.965, 4, shadow],
    [0.24, 4, lip],
    [0.17, 5, shadow],
    [1, -21, brass],
  ])
    hoop(wheel, mat, r * radius, 1.65, 0, 0, z);
  for (let i = 0; i < 6; i++) {
    const a = (tau * (i + 0.5)) / 6;
    for (const d of [0.3, 0.86])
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
      reel(view.scene, -124, -58, 78, -0.25),
      reel(view.scene, 43, 14, 109, -0.27),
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
      view.dispose();
    };
  }, [motion]);
  return <canvas className="reelPair" ref={ref} aria-hidden="true" />;
}
