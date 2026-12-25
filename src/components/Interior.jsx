import { preloadRoom } from "../lib/rooms";
import { detail } from "../lib/detail";
import { useEffect } from "react";
import { useState } from "react";
import { useMedia } from "./Fields";
import Pages from "./Pages";
import { useContext, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Settings } from "../hooks/useSettings";
import { stops } from "../lib/map";
import "./interior.css";

// Coordinates measured on the original 1586 × 992 glass plate.
const facets = [
  [437, 246, 282, 150, "437,246 665,295 719,332 582,396 520,365"],
  [860, 246, 255, 143, "860,329 911,296 1115,246 1071,358 949,389"],
  [333, 372, 275, 151, "333,372 545,419 608,460 411,523"],
  [922, 377, 267, 160, "922,451 1189,377 1081,537"],
  [507, 483, 188, 154, "507,540 695,483 613,637"],
  [753, 503, 223, 141, "753,586 790,509 824,503 976,550 851,644"],
];
function Gem({ item, slot, selected, visit }) {
  const url = useMedia(item.cover);
  const [x, y, width, height, points] = facets[slot];
  const [broken, fail] = useState("");
  if (!url || url === broken) return null;
  return (
    <g
      role="link"
      tabIndex={0}
      aria-label={item.title + " 상세 보기"}
      onClick={visit}
      onKeyDown={(e) => {
        if (e.key === "Enter") visit();
      }}
    >
      <clipPath id={"gem" + slot}>
        <polygon points={points} />
      </clipPath>
      <image
        style={{ pointerEvents: "visiblePainted", cursor: "pointer" }}
        href={url}
        x={x}
        y={y}
        width={width}
        height={height}
        preserveAspectRatio="xMidYMid slice"
        opacity={selected ? 1 : 0.88}
        clipPath={"url(#gem" + slot + ")"}
        onError={() => fail(url)}
      />
      {selected && (
        <polygon points={points} fill="none" stroke="#fff5c4" strokeWidth="3" />
      )}
    </g>
  );
}
export default function Interior({ place, signed, works, publicOwner }) {
  const navigate = useNavigate();
  const visit = (item) =>
    navigate("/portfolio/" + (publicOwner || "preview") + "/" + item.id);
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
          <svg
            className="facets"
            viewBox="0 0 1586 992"
            aria-label="작품별 크리스털"
          >
            {works
              .slice(
                Math.floor((slide % works.length) / 6) * 6,
                Math.floor((slide % works.length) / 6) * 6 + 6,
              )
              .map(
                (item, slot) =>
                  item.cover && (
                    <Gem
                      key={item.id + ":" + item.cover}
                      item={item}
                      slot={slot}
                      selected={work === item}
                      visit={() => visit(item)}
                    />
                  ),
              )}
          </svg>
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
            {publicOwner ? "공개 작품" : place.name}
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
