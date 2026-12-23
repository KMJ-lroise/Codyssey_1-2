import { preloadRoom } from "../lib/rooms";
import { detail } from "../lib/detail";
import { useEffect } from "react";
import { useState } from "react";
import { Cover } from "./Fields";
import Pages from "./Pages";
import { useContext, useRef } from "react";
import { Link } from "react-router-dom";
import { Settings } from "../hooks/useSettings";
import { stops } from "../lib/map";
import "./interior.css";

export default function Interior({ place, signed, works }) {
  const { motion } = useContext(Settings);
  const stage = useRef(null),
    index = stops.indexOf(place);
  const [slide, select] = useState(0),
    work = index === 1 && works[slide % works.length];
  const still = useRef(null);
  useEffect(() => {
    let alive = true,
      stop;
    const img = preloadRoom(index);
    img
      .decode()
      .then(() => {
        if (alive) stop = detail(img, still.current);
      })
      .catch(() => {});
    return () => {
      alive = false;
      stop?.();
    };
  }, [index]);
  function open() {
    const panel = stage.current.nextElementSibling;
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ behavior: motion ? "smooth" : "instant" });
  }
  return (
    <section
      ref={stage}
      className={"interior " + place.path.slice(1)}
      aria-label={place.place}
    >
      <canvas className="roomDetail" aria-hidden="true" ref={still} />
      {index === 0 && <Pages motion={motion} />}
      {index === 1 && (
        <div className="skySilk" aria-hidden="true">
          <i />
          <i />
        </div>
      )}
      <div className="embers" aria-hidden="true">
        {Array.from({ length: 43 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37) % 100) + "%",
              top: ((i * 53) % 96) + "%",
              animationDelay: -i * 0.74 + "s",
              animationDuration: 4 + (i % 6) + "s",
            }}
          />
        ))}
      </div>
      <button
        className="portal"
        onClick={open}
        aria-label={place.name + " 열기"}
      />
      {work && (
        <>
          <div className="exhibit">
            {work.cover ? <Cover item={work} /> : <strong>{work.title}</strong>}
          </div>
          <div className="slideControls">
            <button
              aria-label="이전 작품"
              onClick={() => select((slide + works.length - 1) % works.length)}
            >
              ←
            </button>
            <button onClick={open}>
              {work.title} · {(slide % works.length) + 1} / {works.length}　⊞
            </button>
            <button
              aria-label="다음 작품"
              onClick={() => select((slide + 1) % works.length)}
            >
              →
            </button>
          </div>
        </>
      )}
      <div hidden={!!work} className="roomTitle">
        <span>
          {
            [
              "THE ENCHANTED LIBRARY",
              "THE AURORA OBSERVATORY",
              "THE DEEP SEA CINEMA",
            ][index]
          }
        </span>
        <h1>{["마법 도서관", "천문대", "수중 영화관"][index]}</h1>
        <div>
          <Link to={stops[(index + 2) % 3].path} aria-label="이전 공간">
            ←
          </Link>
          <button onClick={open}>
            {place.name}
            {signed ? " 보기" : " 로그인"}　↓
          </button>
          <Link to={stops[(index + 1) % 3].path} aria-label="다음 공간">
            →
          </Link>
        </div>
      </div>
    </section>
  );
}
