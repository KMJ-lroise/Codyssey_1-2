import YouTube from "react-youtube";
import Vimeo from "@vimeo/player";
import { useEffect, useRef } from "react";
import { useMedia } from "./Fields";
export function parseVideo(link) {
  try {
    const u = new URL(link),
      host = u.hostname.replace(/^(www|m)\./, "");
    if (u.protocol !== "https:") return null;
    if (["youtu.be", "youtube.com", "youtube-nocookie.com"].includes(host)) {
      const code = u.searchParams.get("v") || u.pathname.split("/").pop();
      return /^[\w-]{11}$/.test(code) ? { youtube: code } : null;
    }
    if (["vimeo.com", "player.vimeo.com"].includes(host))
      return { vimeo: link };
    return { url: link };
  } catch {
    return null;
  }
}
export const formatTime = (n) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
export function TimeText({ text, seek }) {
  return text.split(/(\b(?:\d+:)?\d+:[0-5]\d\b)/).map((s, i) =>
    i % 2 ? (
      <button
        className="timestamp"
        key={i}
        onClick={() =>
          seek(s.split(":").reduce((a, v) => 60 * a + Number(v), 0))
        }
      >
        {s}
      </button>
    ) : (
      s
    ),
  );
}
export default function Player({ entry, api, request, onError }) {
  const file = useMedia(entry.video),
    source = parseVideo(entry.link),
    box = useRef(),
    pending = useRef(request);
  function ready(controller) {
    api.current = controller;
    if (pending.current) controller.seek(pending.current.seconds);
    pending.current = null;
  }
  useEffect(() => {
    pending.current = request;
    if (request && api.current) {
      api.current.seek(request.seconds);
      pending.current = null;
    }
  }, [request]);
  useEffect(() => {
    if (source?.vimeo && !entry.video) {
      const p = new Vimeo(box.current, { url: source.vimeo, responsive: true });
      p.ready()
        .then(() =>
          ready({
            time: () => p.getCurrentTime(),
            seek: (n) =>
              p
                .setCurrentTime(n)
                .then(() => p.play())
                .catch(onError),
          }),
        )
        .catch(onError);
      return () => {
        api.current = null;
        p.destroy();
      };
    }
    return () => {
      api.current = null;
    };
  }, []);
  if (!entry.video && source?.youtube)
    return (
      <YouTube
        videoId={source.youtube}
        onError={onError}
        onReady={({ target: p }) =>
          ready({
            time: () => p.getCurrentTime(),
            seek: (n) => {
              p.seekTo(n, true);
              p.playVideo();
            },
          })
        }
      />
    );
  if (!entry.video && source?.vimeo) return <div ref={box} />;
  const url = file || (!entry.video && source?.url);
  return url ? (
    <video
      src={url}
      controls
      playsInline
      controlsList="nodownload"
      onError={onError}
      onLoadedMetadata={(e) => {
        const p = e.target;
        ready({
          time: () => p.currentTime,
          seek: (n) => {
            if (n > p.duration) return onError();
            p.currentTime = n;
            p.play().catch(onError);
          },
        });
      }}
    />
  ) : null;
}
