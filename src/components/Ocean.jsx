import { useEffect, useRef } from "react";
import { ray } from "../lib/manta";
const { sin, cos, pow } = Math,
  tau = 2 * Math.PI;
const vents = new Path2D(
  "M470 0H1260V505L1140 525L1037 550V457Q912 345 795 478L718 449L615 404L552 372L470 270Z M554 557V476Q580 404 603 476V557Z M831 573V498Q853 448 881 498V573Z M950 549V483Q980 438 1000 482V549Z",
);
const colors = ["#93eaff", "#ffc455", "#fa7547", "#70ffce", "#888cff"];
function fish(c, x, y, size, angle, type, beat) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size, size * [0.8, 1.45, 2.2, 1.1, 1.8][type]);
  const tint = colors[type],
    g = c.createLinearGradient(0, -5, 0, 5);
  g.addColorStop(0, "#ccfaff");
  g.addColorStop(0.28, tint);
  g.addColorStop(0.58, "#205379");
  g.addColorStop(1, "#e4ffff");
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-12, 0);
  c.quadraticCurveTo(5, -10, 15, 0);
  c.quadraticCurveTo(6, 9, -12, 0);
  c.fill();
  c.save();
  c.clip();
  if (type === 2 || type === 4) {
    c.strokeStyle = "#fff4c8";
    c.lineWidth = 2;
    for (let j = -6; j < 10; j += 7) {
      c.beginPath();
      c.moveTo(j, -6);
      c.lineTo(j - 2, 6);
      c.stroke();
    }
  }
  c.restore();
  c.fillStyle = tint;
  c.beginPath();
  c.moveTo(-9, 0);
  c.lineTo(-19 + 3 * sin(beat), -5);
  c.lineTo(-16 + 3 * sin(beat), 0);
  c.lineTo(-19 + 3 * sin(beat), 5);
  c.fill();
  c.fillStyle = "#02213b";
  c.beginPath();
  c.arc(10, -0.6, 1, 0, tau);
  c.fill();
  c.restore();
}
function ocean(c, t) {
  c.clearRect(0, 0, 1672, 941);
  c.save();
  c.clip(vents);
  for (const [x, y, h, period, offset] of [
    [577, 570, 325, 11, 2],
    [853, 573, 354, 13, 8],
    [1192, 535, 430, 15, 3],
  ]) {
    const phase = (t + offset) % period;
    if (phase > 8) continue;
    for (let k = 0; k < 132; k++) {
      const a = (phase - k * 0.032 - 0.029 * sin(k * 43)) / 3.45;
      if (a <= 0 || a >= 1) continue;
      const r = 9 + a * (29 + 11 * sin(k * 73)),
        dx = x + (sin(k * 35) + sin(t + a * 7)) * a * 26,
        dy = y - a * h + sin(k * 23) * a * 24;
      const g = c.createRadialGradient(dx, dy, 0, dx, dy, r);
      g.addColorStop(0, "rgba(224,250,255," + 0.21 * (1 - a ** 2) + ")");
      g.addColorStop(1, "#97ecff00");
      c.fillStyle = g;
      c.fillRect(dx - r, dy - r, r * 2, r * 2);
    }
  }
  for (let i = 0; i < 26; i++) {
    let u = (t * 0.073 + 1 - i * 0.023) % 1;
    if (u < 0) continue;
    fish(
      c,
      860 - u * 595,
      531 - 455 * u + 8 * sin(i * 78 + t),
      0.5 + 0.33 * u,
      Math.PI + 0.65,
      1,
      i + t * 6,
    );
  }
  c.restore();
  for (let i = 0; i < 90; i++) {
    const s = i % 3,
      u =
        ((t * (s === 0 ? 66 : 40) + i * 17 + 500 * sin(i * 19) + 2400) % 2100) -
        180;
    let x = s === 2 ? 1672 - u : u,
      y =
        [76, 318, 136][s] +
        sin(i * 482) * 28 +
        10 * cos(t * 0.87 + i) +
        28 * sin(x * 0.006);
    if (s === 1 && (x < 535 || x > 1240)) continue;
    c.globalAlpha =
      s === 1 ? Math.min(0.76, (x - 535) / 100, (1240 - x) / 100) : 0.87;
    fish(
      c,
      x,
      y,
      (s === 0 ? 1.05 : 0.61) * (0.85 + 0.38 * sin(i * 71)),
      (s === 2 ? Math.PI : 0) + 0.13 * cos(t + i),
      [0, 3, 0, 4, 1][i % 5],
      t * 6 + i,
    );
  }
  for (let i = 0; i < 22; i++) {
    const u = (t * 108 + 660 - i * 43 + 1750) % 1750;
    if (u > 1260) continue;
    c.globalAlpha = Math.min(1, u / 90);
    fish(
      c,
      503 + u,
      416 + 59 * sin(u * 0.006 + t * 0.37) + 9 * sin(i * 73 + t),
      (0.72 + u * 0.00063) * (1 + 0.16 * sin(i * 21)),
      0.34 * cos(u * 0.006 + t * 0.37),
      i % 6 === 0 ? 2 : 0,
      i + 6 * t,
    );
  }
  c.globalAlpha = 1;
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
