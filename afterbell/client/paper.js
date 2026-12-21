// The same shift is playable without WebGL; only projection and paint change.
import { passengerPose, drawPassenger } from "./passenger.js";
import { trustRadius } from "../game/rescue.js";
import { classes } from "../game/loadout.js";
import { warning, species } from "../game/bestiary.js";
const hex = (c) => "#" + c.toString(16).padStart(6, "0");
import { stationFor } from "../game/station.js";
export function paperStage(host) {
  const c = document.createElement("canvas");
  host.replaceChildren(c);
  const g = c.getContext("2d");
  let w = 1,
    h = 1,
    k = 1,
    cy = 1;
  function size() {
    w = host.clientWidth;
    h = host.clientHeight;
    k = Math.min(w / 20.1, h / 11.8);
    cy = h * 0.52;
    c.width = w;
    c.height = h;
  }
  new ResizeObserver(size).observe(host);
  size();
  const project = (x, z, y = 0) => ({
    x: w / 2 + x * k,
    y: cy + (z * 0.74 - y * 0.8) * k,
  });
  function oval(x, z, r, col, outline = false) {
    const a = project(x, z);
    g.beginPath();
    g.ellipse(a.x, a.y, r * k, r * k * 0.74, 0, 0, Math.PI * 2);
    g[outline ? "strokeStyle" : "fillStyle"] = col;
    g.lineWidth = Math.max(2, k * 0.085);
    if (outline) g.stroke();
    else g.fill();
  }
  function text(x, z, s, col, sz = 1, y = 0) {
    const a = project(x, z, y);
    g.font = `bold ${Math.max(10, k * sz)}px Georgia`;
    g.textAlign = "center";
    g.fillStyle = col;
    g.fillText(s, a.x, a.y);
  }
  function render(s) {
    const level = stationFor(s.line),
      route = level.route;
    g.fillStyle = "#182f3d";
    g.fillRect(0, 0, w, h);
    const a = project(-9.5, -5.4),
      b = project(9.5, 5.4);
    g.fillStyle = "#" + level.floor.toString(16).padStart(6, "0");
    g.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    g.strokeStyle = "#daa873";
    g.lineWidth = 2;
    g.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
    for (let i = -8; i < 8; i++)
      for (let j = -4; j <= 4; j++) {
        const p = project(i, j);
        g.fillStyle = "#698282";
        g.fillRect(p.x, p.y, 2, 2);
      }
    if (level.scenery === "lanterns") {
      for (let i = -8; i <= 8; i++) {
        const z = -6 + 0.5 * Math.sin(i * 0.75);
        oval(i, z, 0.22, i % 2 ? "#ff9475" : "#ffcf7a");
        text(i, z + 0.43, "│", "#ffcba3", 0.21);
      }
    }
    if (level.scenery === "cafe") {
      for (const x of [-4.9, 0, 4.9]) {
        oval(x, 0.55, 0.66, "#966765");
        for (const side of [-1, 1]) {
          oval(x + side * 0.78, -0.05, 0.21, "#966765");
          oval(x + side * 0.29, -0.52, 0.23, "#966765");
        }
      }
      for (const sign of [-1, 1])
        for (let i = -4; i <= 4; i++) {
          const x = sign * 5.6 + 0.48 * i,
            p = project(x - 0.24, -6.96),
            color = i % 2 === 0 ? "#db6361" : "#ffe1a0";
          g.fillStyle = color;
          g.fillRect(p.x, p.y, 0.49 * k, 0.59 * k);
          oval(x, -6.18, 0.25, color);
          oval(x, -5.62, 0.16, i % 3 === 0 ? "#fa8966" : "#ffd587");
        }
    }
    if (level.scenery === "moon") {
      oval(0.4, 0.2, 3.5, "#7281ab");
      oval(2.1, 0, 3.05, "#" + level.floor.toString(16).padStart(6, "0"));
      for (let n = 0; n < 46; n++) {
        const p = project(
          ((n * 37) % 170) / 10 - 8.5,
          ((n * 23) % 92) / 10 - 4.6,
        );
        g.fillStyle = n % 5 ? "#dbe7ff" : "#ffd9a0";
        g.fillRect(p.x, p.y, 2, 2);
      }
    }
    for (const [i, b] of route.entries()) {
      oval(b.x, b.z, 0.84, i < s.lit ? "#95edc6" : "#b78856");
      text(b.x, b.z + 0.22, b.mark, "#122f37", 0.5);
    }
    for (const e of level.sources) {
      oval(e.x, e.z, 0.68, "#e2ac61");
      text(e.x, e.z + 0.16, "♪", "#17333b", 0.64);
    }
    for (const r of s.rings)
      oval(r.x ?? 0, r.z ?? 0, r.r, r.spent ? "#8baaa1" : "#ffd272", true);
    for (const d of s.drops)
      text(
        d.x,
        d.z,
        d.kind === "fare" ? "◆" : "+",
        d.kind === "fare" ? "#ffcd7e" : "#acffd2",
        0.5,
      );
    const pose = passengerPose(s);
    if (pose && pose.mode !== "riding") {
      if (pose.mode === "waiting")
        oval(pose.x, pose.z, trustRadius, s.note ? "#ffb4d5" : "#d69cbc", true);
      const pos = project(pose.x, pose.z, 0.43);
      drawPassenger(
        g,
        pose.pet,
        pos.x,
        pos.y,
        Math.max(19, k * 1.13),
        pose.mode !== "waiting" || s.note,
      );
    }
    for (const e of s.enemies) {
      const warn = warning(e),
        spec = species[e.kind];
      if (warn) {
        const { x, z, dx = 0, dz = 0, radius, progress } = warn;
        oval(x + dx, z + dz, radius, "#ff745d", true);
        oval(x + dx, z + dz, radius * progress, "#ffc2a8", true);
        if (warn.shape === "lane") {
          const d = Math.hypot(dx, dz) || 1;
          for (const side of [-radius, radius]) {
            const sx = x + (side * dz) / d,
              sz = z - (side * dx) / d;
            const a = project(sx, sz),
              b = project(sx + dx, sz + dz);
            g.beginPath();
            g.moveTo(a.x, a.y);
            g.lineTo(b.x, b.y);
            g.strokeStyle = "#ff745d";
            g.stroke();
          }
        }
      }
      const scale = spec.scale;
      for (const side of [-1, 1])
        oval(e.x + side * 0.31 * scale, e.z, 0.31 * scale, hex(spec.color));
      oval(e.x, e.z, 0.23 * scale, "#261c31");
      text(e.x, e.z + 0.13 * scale, String(e.hp), "#fff4ce", 0.35 * scale);
    }
    for (const effect of s.effects) {
      oval(
        effect.x,
        effect.z,
        (effect.radius ?? 1.6) *
          (1 - (0.93 * effect.life) / (effect.duration ?? 0.33)),
        hex(effect.color ?? 0x9df5ce),
        true,
      );
    }
    for (const a of s.peers ?? []) {
      oval(
        a.p.x,
        a.p.z,
        0.44,
        a.p.hp ? hex(classes[a.p.role].color) : "#e59291",
      );
      text(a.p.x, a.p.z + 0.14, a.note ? "♫" : String(a.slot), "#183740", 0.44);
    }
    if (s.p.guard > 0 || s.p.haste > 0)
      oval(s.p.x, s.p.z, 0.7, "#fff1ba", true);
    oval(s.p.x, s.p.z, 0.48, hex(classes[s.p.role].color));
    text(s.p.x, s.p.z + 0.19, "▲", "#173e49", 0.6);
    if (s.p.stats.comet && s.p.dash && s.phase === "play")
      oval(s.p.x, s.p.z, s.p.stats.comet, "#ffc6e6", true);
    if (s.p.swing) oval(s.p.x, s.p.z, s.p.stats.reach * 0.75, "#a7edcc", true);
    if (s.note) text(s.p.x + 0.53, s.p.z, "♫", "#ffd074", 0.75, 0.65);
    if (s.lit === route.length) {
      const x = (1 - s.train) ** 2 * 20;
      const a = project(x - 4, -7.4);
      g.fillStyle = "#bf693a";
      g.fillRect(a.x, a.y, 8 * k, 1.36 * k);
      g.fillStyle = "#205259";
      g.fillRect(a.x, a.y, 8 * k, 0.18 * k);
      for (const side of [-1, 1])
        for (let i = 1; i <= 4; i++) {
          const b = project(x + side * (0.77 * i + 0.21) - 0.3, -6.99);
          g.fillStyle = "#ffe19e";
          g.fillRect(b.x, b.y, 0.6 * k, 0.57 * k);
        }
      text(x, -6.2, "TRAM", "#fff3cb", 0.44);
      if (pose?.mode === "riding") {
        const b = project(x + 1.75, -6.63);
        drawPassenger(g, pose.pet, b.x, b.y, Math.max(14, k * 0.74));
      }
    }
  }
  return { render, project, mode: "paper" };
}
