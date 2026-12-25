import { preloadRoom } from "../lib/rooms";
import Falls from "../components/Falls";

import Journey, { Atmosphere } from "../components/Journey";
import { useNavigate } from "react-router-dom";
import { useCallback } from "react";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import islands from "../islands.png";
import { stops } from "../lib/map";

function Target({ stop, box, station }) {
  const [x, y, w, h] = box;
  const name = stop.place + (station ? "역" : "") + " · " + stop.name;
  return (
    <Link
      to={stop.path}
      className="target"
      onPointerEnter={() => preloadRoom(stops.indexOf(stop))}
      onFocus={() => preloadRoom(stops.indexOf(stop))}
      aria-label={name}
      style={{ left: x + "%", top: y + "%", width: w + "%", height: h + "%" }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const px = Math.min(innerWidth - 190, e.clientX + 15);
        e.currentTarget.style.setProperty(
          "--x",
          ((px - r.left) / r.width) * 100 + "%",
        );
        e.currentTarget.style.setProperty(
          "--y",
          ((e.clientY + 14 - r.top) / r.height) * 100 + "%",
        );
      }}
    >
      <span>{name}</span>
    </Link>
  );
}
export default function Home({ motion }) {
  const nav = useNavigate(),
    [trip, enter] = useState(null);
  const finish = useCallback(() => nav(stops[trip].path), [trip, nav]);
  useEffect(() => {
    if (!motion && trip !== null) finish();
  }, [motion, trip, finish]);
  function travel(e) {
    const a = e.target.closest("a");
    if (!motion || !a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const index = stops.findIndex((s) => a.href.endsWith(s.path));
    if (index < 0) return;
    preloadRoom(index);
    e.preventDefault();

    setStop(index);
    setZoom(1.65);
    enter(index);
  }
  const [zoom, setZoom] = useState(1);
  const [stop, setStop] = useState(1);
  const scene = useRef(),
    start = useRef();
  function jump(d) {
    setStop((i) => (i + d + 3) % 3);
    setZoom(1.75);
  }
  useEffect(() => {
    function wheel(e) {
      if (e.ctrlKey || e.target.closest("header")) return;
      e.preventDefault();
      const step =
        Math.sign(e.deltaY) *
        Math.min(0.3, Math.abs(e.deltaY) * (e.deltaMode ? 0.08 : 0.003));
      setZoom((v) => Math.min(2.3, Math.max(1, v + step)));
    }
    function key(e) {
      if (e.altKey || e.target.closest("header")) return;
      if (e.key === "Escape") setZoom(1);
      if (e.key === "ArrowLeft") jump(-1);
      if (e.key === "ArrowRight") jump(1);
    }
    const el = scene.current;
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    return () => {
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
    };
  }, []);
  return (
    <main
      onClickCapture={travel}
      ref={scene}
      className="scene"
      onTouchStart={(e) => (start.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - start.current;
        if (Math.abs(dx) > 60) jump(dx < 0 ? 1 : -1);
      }}
    >
      <div className="viewport">
        <div
          className={"world visiting" + trip}
          style={{
            transform: "scale(" + zoom + ")",
            transformOrigin: stops[stop].focus + "% 39%",
            "--scale": zoom,
          }}
        >
          <img
            draggable="false"
            src={islands}
            alt="도서관, 천문대와 심해 영화관을 잇는 하늘섬 철도"
          />

          <Falls trip={trip} />
          {motion && <Atmosphere />}
          {stops.map((s, i) =>
            s.boxes.map((b, j) => (
              <Target key={s.path + j} stop={s} box={b} station={j} />
            )),
          )}
        </div>
      </div>
      <div className="travel">
        <button aria-label="이전 섬" onClick={() => jump(-1)}>
          ←
        </button>
        <button onClick={() => setZoom(1)}>
          {zoom === 1 ? "전체 지도" : "축소 ↙"}
        </button>
        <button aria-label="다음 섬" onClick={() => jump(1)}>
          →
        </button>
      </div>
      <div className="mobile">
        {stops.map((s) => (
          <Link key={s.path} to={s.path}>
            {s.name}
          </Link>
        ))}
      </div>
      {trip !== null && <Journey index={trip} finish={finish} />}
    </main>
  );
}
