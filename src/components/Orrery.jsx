import map from "../islands.png";
export default function Orrery() {
  return (
    <svg aria-hidden="true" className="instrument" viewBox="0 0 1536 1024">
      <defs>
        <clipPath id="fixedStar">
          <circle cx="850" cy="265" r="35" />
        </clipPath>
        <linearGradient id="metal">
          <stop stopColor="#774117" />
          <stop offset=".25" stopColor="#ffde8f" />
          <stop offset=".46" stopColor="#aa6a26" />
          <stop offset=".78" stopColor="#fff2c7" />
          <stop offset="1" stopColor="#70421c" />
        </linearGradient>
        <radialGradient id="lightStar">
          <stop stopColor="#fffde6" />
          <stop offset=".28" stopColor="#ffe58c" stopOpacity=".65" />
          <stop offset="1" stopColor="#ffc65a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M845 350 L855 350 859 369 841 369 Z" fill="url(#metal)" />
      <ellipse cx="850" cy="354" rx="11" ry="4" fill="url(#metal)" />
      <g transform="translate(850,265)">
        {[
          [130, 32, -11, 52],
          [93, 69, -51, -108],
          [90, 56, -77, 162],
          [112, 25, 19, -96],
        ].map(([rx, ry, start, turn], i) => (
          <g key={i}>
            <animateTransform
              attributeName="transform"
              type="rotate"
              from={start}
              to={start + turn}
              dur="3s"
              fill="freeze"
            />
            <ellipse
              rx={rx}
              ry={ry}
              fill="none"
              stroke="#4b2618"
              strokeWidth={i === 0 ? 8 : 5}
            />
            <ellipse
              rx={rx}
              ry={ry}
              fill="none"
              stroke="url(#metal)"
              strokeWidth={i === 0 ? 6 : 3.5}
            />
            <ellipse
              rx={rx - 1}
              ry={ry - 1}
              fill="none"
              stroke="#ffeab1"
              strokeWidth=".6"
              strokeDasharray="1 4"
            />
            <circle cx={rx} r="6" fill="url(#metal)" stroke="#7c470f" />
          </g>
        ))}
      </g>
      <image href={map} width="1536" height="1024" clipPath="url(#fixedStar)" />
      <circle
        cx="850"
        cy="265"
        r="104"
        fill="url(#lightStar)"
        className="starFlare"
      />
      {[
        [664, 373],
        [699, 391],
        [722, 360],
        [969, 383],
        [997, 363],
        [1013, 394],
      ].map(([x, y]) => (
        <circle
          key={x}
          cx={x}
          cy={y}
          r="50"
          fill="url(#lightStar)"
          className="prismFlare"
        />
      ))}
    </svg>
  );
}
