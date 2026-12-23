import shelves from "../shelves.webp";
import library from "../reviews.webp";

// The paths follow the outlines of the illustrated pages in the original artwork.
const shapes = [
  "M95 268L114 269 107 256 143 264 126 236 190 259Q148 215 214 194L267 176 248 215Q218 209 199 219Q197 249 239 307Q245 236 305 214L354 214 333 235 317 270 364 258 398 256 385 265 402 268 348 366 263 394Q249 404 231 388L151 357Z",
  "M221 160Q268 161 300 204Q275 171 221 160Z",
  "M283 137Q318 145 331 175L309 169Q304 150 283 137Z",
  "M258 225Q269 207 313 203L286 209Z",
  "M346 206Q371 176 395 184L377 190Z",
  "M434 185Q454 151 481 158L465 173Z",
  "M368 236Q392 221 418 202L405 223Z",
  "M389 236Q425 243 440 233L423 249Z",
  "M340 260L398 242 374 255Z",
  "M397 343Q423 309 468 305L452 323Q425 319 397 343Z",
];
export default function Pages({ motion }) {
  if (!motion) return null;
  return (
    <svg className="floatingVolume" viewBox="0 0 836 470.5" aria-hidden="true">
      <defs>
        <image id="sourceBook" href={library} width="836" height="470.5" />
        {shapes.map((d, i) => (
          <clipPath key={i} id={"leaf" + i}>
            <path d={d} />
          </clipPath>
        ))}
        <clipPath id="emptyShelves">
          {shapes.map((d) => (
            <path key={d} d={d} />
          ))}
        </clipPath>
      </defs>
      <image
        href={shelves}
        width="836"
        height="470.5"
        clipPath="url(#emptyShelves)"
      />
      {shapes.map((d, i) => (
        <g
          key={i}
          className={i ? "sheetLift" : "volumeLift"}
          style={{
            animationDuration: (i ? 4 + (i % 4) : 7) + "s",
            animationDelay: -i * 1.35 + "s",
          }}
        >
          <use href="#sourceBook" clipPath={"url(#leaf" + i + ")"} />
        </g>
      ))}
    </svg>
  );
}
