// The same shift is playable without WebGL; only projection and paint change.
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
    for (const e of s.enemies) {
      if (e.mode === "warn") oval(e.x, e.z, 0.8, "#ff977b", true);
      text(e.x, e.z, "◆", "#ffac9e", 0.85);
    }
    for (const a of s.peers ?? []) {
      oval(a.p.x, a.p.z, 0.44, a.p.hp ? "#f9be82" : "#e59291");
      text(a.p.x, a.p.z + 0.14, a.note ? "♫" : String(a.slot), "#183740", 0.44);
    }
    oval(s.p.x, s.p.z, 0.48, "#aeedd0");
    text(s.p.x, s.p.z + 0.19, "▲", "#173e49", 0.6);
    if (s.p.swing) oval(s.p.x, s.p.z, s.p.stats.reach * 0.75, "#a7edcc", true);
    if (s.note) text(s.p.x + 0.53, s.p.z, "♫", "#ffd074", 0.75, 0.65);
    if (s.lit === route.length)
      text((1 - s.train) * 12, -5.6, "▰  LAST TRAM  ▰", "#ffe0a4", 0.7);
  }
  return { render, project, mode: "paper" };
}
