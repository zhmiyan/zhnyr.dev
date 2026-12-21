// A small original station chime. No samples or background tracks to fetch.
import { stationFor } from "../game/station.js";
export function stationAudio() {
  let ctx,
    on = true;
  function wake() {
    if (!on) return;
    try {
      ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
    } catch {}
  }
  function tone(f, start, len, volume = 0.07, shape = "sine", to = f) {
    if (!on || !ctx || ctx.state !== "running") return;
    const t = ctx.currentTime + start,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = shape;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + len + 0.01);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  }
  return {
    wake,
    enable(v) {
      on = !!v;
      if (v) wake();
    },
    play(id, lit, line) {
      if (id === "fare" || id === "repair") tone(740, 0, 0.1, 0.035);
      if (id === "pulse") {
        tone(196, 0, 0.42, 0.036);
        if (stationFor(line).duet) tone(294, 0, 0.42, 0.032);
      }
      if (id === "dash") tone(190, 0, 0.14, 0.045, "triangle", 480);
      if (id === "skill") {
        tone(392, 0, 0.23, 0.055, "triangle", 784);
        tone(988, 0.09, 0.38, 0.038);
      }
      if (id === "purr") {
        tone(510, 0, 0.15, 0.045, "sine", 830);
        tone(830, 0.11, 0.22, 0.04, "sine", 630);
      }
      if (id === "rescue")
        [659, 831, 988, 1319].forEach((f, i) =>
          tone(f, 0.28 + 0.068 * i, 0.24, 0.035),
        );
      if (id === "scatter") tone(490, 0, 0.32, 0.03, "sine", 294);
      if (id === "nine") tone(370, 0.12, 0.5, 0.06, "triangle", 880);
      if (id === "catch") {
        tone(587, 0, 0.24);
        tone(880, 0.1, 0.37);
      }
      if (id === "swat") tone(290, 0, 0.13, 0.035, "triangle", 110);
      if (id === "swing") tone(145, 0, 0.09, 0.021, "triangle", 290);
      if (id === "flare") tone(390, 0, 0.23, 0.044, "triangle", 96);
      if (id === "combo")
        [659, 880, 1175].forEach((f, i) => tone(f, i * 0.055, 0.22, 0.04));
      if (id === "fumble" || id === "lose")
        tone(350, 0.1, 0.45, 0.045, "sine", 80);
      if (id === "hurt") tone(136, 0, 0.34, 0.07, "triangle", 66);
      if (id === "bell") {
        const f = stationFor(line).route[lit - 1]?.pitch ?? 330;
        [1, 1.5, 2].forEach((k, i) => tone(f * k, i * 0.12, 0.62, 0.06));
      }
      if (id === "guardian")
        [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.54));
      if (id === "tram" || id === "win") {
        [392, 494, 587, 784].forEach((f, i) => tone(f, i * 0.14, 0.6, 0.06));
      }
    },
  };
}
