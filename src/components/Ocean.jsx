import FilmReels from "./FilmReels";
import { useEffect, useRef } from "react";
import { ray } from "../lib/manta";
const { sin, cos } = Math,
  tau = 2 * Math.PI;
const vents = new Path2D(
  "M0 0H1267V514Q1207 531 1167 552L1101 559L1040 549V451Q924 373 795 466L717 450L607 397L570 359L473 310L400 215L0 105Z M552 550V466Q577 411 604 464L600 558Q568 542 552 550Z M639 566V491Q660 450 683 493V541Z M828 579V497Q853 449 882 497V570L849 588Z M951 550V482Q975 438 1000 484V551Z",
);
// Screen parapet, distant arch cutouts and the projector are at different depths.
const shoal = new Path2D(
  "M0 0H1672V941H0Z M0 0H59L48 91L132 109L145 150Q244 82 417 231L451 283L550 339L530 606H0Z",
);
const colors = ["#93eaff", "#ffc455", "#fa7547", "#70ffce", "#888cff"];
function fish(c, x, y, size, angle, type, beat) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(0.97 + 0.055 * cos(beat), 1);
  c.fillStyle = colors[type] + "ac";
  c.beginPath();
  c.moveTo(-6, -2);
  c.quadraticCurveTo(-6, -6, -9, type === 4 ? -13 : -6);
  c.lineTo(5, -3);
  c.fill();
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
  c.fillStyle = "#aff6ff9e";
  c.beginPath();
  c.moveTo(5, 0);
  c.quadraticCurveTo(-5, 2, -5, 5 + 1.4 * sin(beat));
  c.lineTo(2, 2);
  c.fill();
  c.strokeStyle = "#dcfcffa8";
  c.lineWidth = 0.53;
  c.beginPath();
  c.moveTo(-10, -0.9);
  c.quadraticCurveTo(5, -7, 13, -1);
  c.stroke();
  c.fillStyle = "#02213b";
  c.beginPath();
  c.arc(10, -0.6, 1, 0, tau);
  c.fill();
  c.restore();
}
function rays(c, t) {
  c.save();
  c.globalCompositeOperation = "lighter";
  // The bright surface splits into moving, soft-sided pencils of light.
  for (let i = 0; i < 31; i++) {
    const origin = 402 + 25 * i + 12 * sin(0.83 * t + i),
      phase = i * 7.37,
      length = 325 + 124 * cos(phase + 0.52 * t),
      width = 13 + 19 * (1 + cos(phase)),
      slant =
        (origin - 814) * 0.0014 +
        0.123 * sin(0.82 * t + phase) +
        0.04 * cos(0.49 * t + i);
    c.save();
    c.translate(origin, 0);
    c.transform(1, 0, slant, 1, 0, 0);
    const light = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, "#a6faff");
    light.addColorStop(0.37, "#6deaff8a");
    light.addColorStop(1, "#3ccaff00");
    c.globalAlpha = 0.045 + 0.11 * (1 + sin(1.2 * t + phase)) * 0.5;
    c.scale(width, length);
    c.fillStyle = light;
    c.fillRect(-1, 0, 2, 1);
    c.restore();
  }
  c.restore();
}
function bubbles(c, t) {
  c.save();
  for (let i = 1; i < 122; i++) {
    const seed = sin(73 * i) * 1827.32,
      frac = seed - Math.floor(seed);
    const size = 1 + 6.9 * frac ** 3,
      rate = 30 + 4 * size + 18 * cos(i * 173);
    const y = 811 - ((t * rate + i * 135.77) % 835);
    const x =
      835 +
      772 * sin(11.33 * i) +
      17 * sin(0.9 * t + i * 0.45 + y * 0.012) +
      3 * cos(2 * t + i);
    const r = size * (1.04 - y * 0.00032);
    c.save();
    c.translate(x, y);
    c.rotate(0.24 * sin(2.52 * t + i));
    c.scale(1 + 0.09 * sin(t * 3 + i), 0.91 + 0.14 * cos(t * 3 + i));
    c.globalAlpha =
      Math.max(0, Math.min(0.77, (805 - y) / 182)) * (0.46 + 0.32 * frac);
    const g = c.createRadialGradient(-0.15 * r, 0.14 * r, 0, 0, 0, r);
    g.addColorStop(0, "#00548700");
    g.addColorStop(0.72, "#00294c45");
    g.addColorStop(0.91, "#97ecff91");
    g.addColorStop(1, "#e1ffff05");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.fill();
    for (const [a, b, w, col] of [
      [3.79, 4.83, 0.18, "#fff"],
      [0.51, 1.88, 0.12, "#a2eaff"],
      [3.46, 3.64, 0.14, "#fff"],
    ]) {
      c.strokeStyle = col;
      c.lineWidth = w * r;
      c.beginPath();
      c.arc(0, 0, 0.81 * r, a, b);
      c.stroke();
    }
    c.restore();
  }
  c.restore();
}
function ocean(c, t) {
  c.clearRect(0, 0, 1672, 941);
  rays(c, t);
  c.save();
  c.clip(vents);
  for (const [x, y, h, period, offset] of [
    [577, 570, 325, 11, 2],
    [853, 573, 354, 13, 8],
    [1192, 553, 452, 15, 3],
  ]) {
    const phase = (t + offset) % period;
    if (phase > 8) continue;
    for (let k = 0; k < 132; k++) {
      const jitter = (sin(k * 25.31) + cos(18.62 * k)) * 0.048;
      const a = (phase - k * 0.0315 - jitter) / (3.5 + 0.32 * cos(k * 199));
      if (a <= 0 || a >= 1) continue;
      const r = 9 + a * (38 + 13 * sin(k * 73)),
        dx =
          x +
          (sin(k * 35) + sin(0.76 * t + a * 7) + 0.5 * cos(9 * a - t)) * a * 21,
        dy = y - a * h + sin(k * 23) * a * 37;
      const g = c.createRadialGradient(dx, dy, 0, dx, dy, r);
      g.addColorStop(
        0,
        "rgba(224,250,255," +
          0.19 * (1 - a ** 2) * (0.83 + 0.17 * sin(k * 78)) +
          ")",
      );
      g.addColorStop(1, "#97ecff00");
      c.fillStyle = g;
      c.fillRect(dx - r, dy - r, r * 2, r * 2);
    }
  }
  c.restore();
  c.save();
  c.clip(vents);
  for (let i = 0; i < 26; i++) {
    let u = (t * 0.073 + 1 - i * 0.023) % 1;
    if (u < 0) continue;
    c.globalAlpha = 0.74 * Math.min(1, u * 14, (1 - u) * 9);
    fish(
      c,
      855 - u * 759,
      542 - 512 * u - 85 * sin(Math.PI * u) + 8 * sin(i * 78 + t),
      0.5 + 0.33 * u,
      Math.PI + Math.atan((512 + 267 * cos(Math.PI * u)) / 759),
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
    if (s !== 1) c.globalAlpha *= 0.75;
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
}
function foreground(c, t) {
  c.clearRect(0, 0, 1672, 941);
  c.save();
  c.clip(shoal, "evenodd");
  for (let i = 0; i < 22; i++) {
    const u = (t * 108 + 660 - i * 43 + 1750) % 1750;
    if (u > 1340) continue;
    c.globalAlpha = Math.min(1, 0.55 + u / 1100);
    fish(
      c,
      407 + u,
      416 + 59 * sin(u * 0.006 + t * 0.37) + 9 * sin(i * 73 + t),
      (0.72 + u * 0.00063) * (1 + 0.16 * sin(i * 21)),
      0.34 * cos(u * 0.006 + t * 0.37),
      i % 6 === 0 ? 2 : 0,
      i + 6 * t,
    );
  }
  c.restore();
  c.globalAlpha = 1;
  bubbles(c, t);
}
export default function Ocean({ motion }) {
  const water = useRef(),
    near = useRef(),
    manta = useRef();
  useEffect(() => {
    const ctx = water.current.getContext("2d"),
      front = near.current.getContext("2d"),
      model = ray(manta.current);
    let raf,
      time = 0,
      last = performance.now();
    function tick(now) {
      time += Math.min(0.1, (now - last) / 1000);
      last = now;
      ocean(ctx, motion ? time : 0);
      foreground(front, motion ? time : 0);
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
      <svg
        aria-hidden="true"
        width="0"
        height="0"
        style={{ position: "absolute" }}
      >
        <defs>
          <clipPath id="deep-water" clipPathUnits="objectBoundingBox">
            <path
              transform="scale(.000598086 .0010627)"
              clipRule="evenodd"
              d="M0 0H1672V941H0Z
            M0 117L51 124L79 100L109 91L132 104L141 124L136 149L174 165L186 144L213 134L278 142L329 162L376 201L419 221L416 268L465 299L501 329L510 311L531 306L553 363L523 606H0Z
            M1265 331C1264 233 1405 201 1405 303C1405 412 1266 438 1265 331Z
            M1408 287C1405 126 1629 78 1613 242C1600 390 1416 423 1408 287Z
            M1248 424L1310 422L1320 399L1565 360L1576 586L1314 583L1309 476L1248 474Z"
            />
          </clipPath>
        </defs>
      </svg>
      <canvas
        className="oceanLife"
        style={{ clipPath: "url(#deep-water)" }}
        ref={manta}
        aria-hidden="true"
      />
      <FilmReels motion={motion} />
      <canvas
        className="oceanLife"
        width="1672"
        height="941"
        ref={near}
        aria-hidden="true"
      />
    </>
  );
}
