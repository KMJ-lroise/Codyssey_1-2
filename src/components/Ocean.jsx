import { useEffect, useRef } from "react";
import { stage, T, mesh, tau } from "../lib/stage";
import image from "../manta.webp";

const { sin, cos, pow } = Math;
function ray(canvas) {
  const view = stage(canvas, 1672, 941, 1);
  if (!view) return;
  const texture = new T.TextureLoader().load(image);
  texture.colorSpace = T.SRGBColorSpace;
  const body = mesh(
    view.scene,
    new T.PlaneGeometry(762, 325, 70, 34),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: T.DoubleSide,
    }),
  );
  const pos = body.geometry.attributes.position,
    rest = pos.array.slice();
  return {
    draw(t) {
      body.position.set(10 - 172 * sin(0.19 * t), 298 + 29 * cos(0.55 * t), 0);
      body.rotation.set(
        0.12 * cos(t),
        0.26 * sin(t * 0.45),
        0.045 * cos(0.62 * t),
      );
      for (let i = 0; i < pos.count; i++) {
        const x = rest[3 * i],
          y = rest[3 * i + 1],
          wing = Math.max(0, y + 34),
          tail = Math.max(0, x - 85) / 296;
        const bend = 0.92 * sin(1.44 * t - 0.005 * x - 0.006 * wing);
        pos.setXYZ(
          i,
          x + wing * 0.09 * sin(t),
          y + wing * (cos(bend) - 1) + tail * 24 * sin(2 * t - x * 0.013),
          wing * sin(bend) + tail * 27 * cos(1.8 * t - x * 0.016),
        );
      }
      pos.needsUpdate = true;
      view.draw();
    },
    dispose() {
      texture.dispose();
      view.dispose();
    },
  };
}
function ocean(c, t) {
  c.clearRect(0, 0, 1672, 941);
  c.save();
  c.globalCompositeOperation = "lighter";
  for (let j = 0; j < 19; j++) {
    const x = 210 + j * 64 + 22 * sin(0.74 * t + j),
      base = x + (x - 850) * 0.39 + 60 * cos(t * 0.52 + j);
    const g = c.createLinearGradient(x, 0, base, 510);
    g.addColorStop(0, "rgba(111,222,255," + (0.055 + 0.047 * sin(t + j)) + ")");
    g.addColorStop(1, "#69dbff00");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + 25, 0);
    c.lineTo(base + 106, 520);
    c.lineTo(base - 47, 520);
    c.fill();
  }
  for (const [x, y, h, period, offset] of [
    [578, 532, 88, 10, 1],
    [850, 559, 92, 13, 7],
    [1219, 509, 275, 15, 3],
  ]) {
    const phase = (t + offset) % period;
    if (phase > 6) continue;
    for (let k = 0; k < 55; k++) {
      const a = (phase - k * 0.039) / 3.7;
      if (a <= 0 || a >= 1) continue;
      const r = 6 + a * 29,
        dx = x + (sin(k * 35) * 1.65 + sin(t + a * 5)) * a * 16,
        dy = y - a * h;
      const g = c.createRadialGradient(dx, dy, 0, dx, dy, r);
      g.addColorStop(
        0,
        "rgba(214,244,255," +
          (h > 100 ? 0.116 : 0.058) * sin(Math.PI * a) +
          ")",
      );
      g.addColorStop(1, "#b0eaff00");
      c.fillStyle = g;
      c.fillRect(dx - r, dy - r, r * 2, r * 2);
    }
  }
  c.restore();
  for (let i = 0; i < 88; i++) {
    const s = i % 3,
      dir = s === 1 ? -1 : 1;
    const u =
      (t * (s === 2 ? 38 : 53) + i * 13 + 105 * sin(i * 17) + 2000) % 1910;
    const x = dir === 1 ? u - 95 : 1770 - u,
      y =
        [67, 321, 551][s] +
        sin(i * 482) * 32 +
        19 * cos(t * 0.87 + i) +
        22 * sin(x * 0.006);
    if (s && (x < 495 || x > 1240)) continue;
    c.save();
    c.translate(x, y);
    c.scale(dir, 1);
    c.rotate(0.14 * sin(t + i));
    c.globalAlpha = s
      ? Math.min(1, (x - 495) / 90, (1240 - x) / 80) * 0.8
      : 0.9;
    const size =
      (s === 0 ? 1.12 : s === 1 ? 0.84 : 0.48) * (0.83 + 0.23 * sin(71 * i));
    c.scale(size, size);
    let g = c.createLinearGradient(0, -5, 0, 5);
    g.addColorStop(0, s === 2 ? "#ffdb68" : "#aefaff");
    g.addColorStop(0.32, s === 2 ? "#d9993a" : "#1276a0");
    g.addColorStop(0.77, "#e2fbff");
    g.addColorStop(1, "#2486a3");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-11, 0);
    c.quadraticCurveTo(4, -9, 15, 0);
    c.quadraticCurveTo(6, 7, -11, 0);
    c.fill();
    c.beginPath();
    c.moveTo(-9, 0);
    c.lineTo(-17 + 3 * sin(6 * t + i), -5);
    c.lineTo(-16 + 3 * sin(6 * t + i), 5);
    c.fill();
    c.fillStyle = "#002945";
    c.beginPath();
    c.arc(10, -0.5, 1, 0, tau);
    c.fill();
    c.restore();
  }
  for (let i = 0; i < 4; i++) {
    const x = 620 + i * 119 + 67 * cos(0.23 * t + i),
      y = 485 + 58 * sin(0.38 * t + 2 * i);
    c.save();
    c.translate(x, y);
    c.rotate(t * 0.25 + i);
    const r = 8 + 6 * (1 + sin(3 * i));
    const g = c.createRadialGradient(0, 0, 1, 0, 0, r);
    g.addColorStop(0, "#ffd085");
    g.addColorStop(0.46, "#ff855e");
    g.addColorStop(1, "#a22747");
    c.fillStyle = g;
    for (let arm = 0; arm < 5; arm++) {
      c.rotate(tau / 5);
      const l = r * (1 + 0.14 * sin(arm + t)),
        curl = l * 0.18 * cos(arm + t);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-0.28 * r, 0);
      c.bezierCurveTo(-0.19 * r, -l * 0.52, curl - l * 0.09, -l, curl, -l);
      c.bezierCurveTo(curl + l * 0.12, -l, 0.21 * r, -0.46 * l, 0.28 * r, 0);
      c.fill();
      c.fillStyle = "#ffe5afa1";
      for (let d = 0.22; d < 0.82; d += 0.15) {
        c.beginPath();
        c.arc(curl * d * d, -d * l, 0.7, 0, tau);
        c.fill();
      }
    }
    c.restore();
  }
  for (let i = 0; i < 103; i++) {
    let r = 1.2 + 6 * pow(0.5 + 0.5 * sin(i * 74), 3),
      y = 790 - ((i * 139 + t * (25 + 27 * (1 + sin(41 * i)) + r * 3)) % 810);
    let x = ((i * 353) % 1650) + 12 * sin(t * 1.3 + i + y * 0.012);
    c.globalAlpha = Math.min(0.78, Math.max(0, (790 - y) / 155)) * 0.77;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "#02314c25");
    g.addColorStop(0.68, "#72daff22");
    g.addColorStop(0.94, "#c1f7ffbc");
    g.addColorStop(1, "#baf5ff11");
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
    c.strokeStyle = "#fff";
    c.lineWidth = r * 0.16;
    c.beginPath();
    c.arc(x, y, r * 0.73, 3.7, 4.55);
    c.stroke();
  }
  c.globalAlpha = 1;
}
export default function Ocean({ motion }) {
  const water = useRef(),
    manta = useRef();
  useEffect(() => {
    const ctx = water.current.getContext("2d"),
      model = ray(manta.current);
    let raf,
      time = 0,
      last = performance.now();
    function tick(now) {
      time += Math.min(0.1, (now - last) / 1000);
      last = now;
      ocean(ctx, motion ? time : 0);
      model?.draw(motion ? time : 0);
      if (motion || time < 2) raf = requestAnimationFrame(tick);
    }
    tick(last);
    return () => {
      cancelAnimationFrame(raf);
      model?.dispose();
    };
  }, [motion]);
  return (
    <>
      <canvas
        className="oceanLife"
        width="1672"
        height="941"
        ref={water}
        aria-hidden="true"
      />
      <canvas className="oceanLife" ref={manta} aria-hidden="true" />
    </>
  );
}
