import { useContext, useRef } from "react";
import { Link } from "react-router-dom";
import { Settings } from "../hooks/useSettings";
import { stops } from "../lib/map";
import "./interior.css";

export default function Interior({ place, signed }) {
  const { motion } = useContext(Settings);
  const stage = useRef(null),
    index = stops.indexOf(place);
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
      <div className="roomTitle">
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
