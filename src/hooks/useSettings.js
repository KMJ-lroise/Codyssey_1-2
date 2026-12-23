import { useState, useEffect } from "react";
import { period } from "../lib/map";
let audio;
function chime() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  audio.resume();
  for (const hz of [523, 784]) {
    const tone = audio.createOscillator(),
      gain = audio.createGain(),
      now = audio.currentTime;
    tone.frequency.value = hz;
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(now + 0.5);
  }
}
export default function useSettings() {
  const [mode, setMode] = useState(() =>
    new URLSearchParams(location.search).get("sky") === "night"
      ? "밤"
      : localStorage.sky || "자동",
  );
  const [clock, setClock] = useState(() => period(new Date()));
  const [motion, setMotion] = useState(sessionStorage.motion !== "off");
  const [sound, setSound] = useState(sessionStorage.sound !== "off");
  useEffect(() => {
    const timer = setInterval(() => setClock(period(new Date())), 1000);
    return () => clearInterval(timer);
  }, []);
  return {
    mode,
    sky: mode === "자동" ? clock : mode,
    motion,
    sound,
    choose(m) {
      localStorage.sky = m;
      setMode(m);
    },
    toggleMotion() {
      sessionStorage.motion = motion ? "off" : "on";
      setMotion(!motion);
    },
    toggleSound() {
      sessionStorage.sound = sound ? "off" : "on";
      setSound(!sound);
      if (!sound) chime();
    },
    play() {
      if (sound) chime();
    },
  };
}

import { createContext } from "react";
export const Settings = createContext(null);
