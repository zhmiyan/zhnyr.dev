// The same shift is playable without WebGL; only projection and paint change.
import { passengerPose, drawPassenger } from "./passenger.js";
import { trustRadius } from "../game/rescue.js";
import { classes } from "../game/loadout.js";
import { warning, species } from "../game/bestiary.js";
const hex = (c) => "#" + c.toString(16).padStart(6, "0");
import { stationFor } from "../game/station.js";
export function paperStage(host) {
  let tramPaint;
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
    g.fillStyle = level.scenery === "observatory" ? hex(level.sky) : "#182f3d";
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
    if (level.scenery === "kites" || level.scenery === "observatory") {
      g.save();
      g.translate(w / 2, cy);
      g.scale(k, 0.74 * k);
      drawSkyTiles(g, level.scenery);
      if (level.scenery === "kites") drawMarket(g);
      else drawObservatory(g);
      g.restore();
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
        if (warn.inner) {
          const a = project(x, z);
          g.beginPath();
          for (const r of [radius, warn.inner]) {
            g.moveTo(a.x + r * k, a.y);
            g.ellipse(a.x, a.y, r * k, r * k * 0.74, 0, 0, Math.PI * 2);
          }
          g.fillStyle = `rgba(255,83,57,${0.32 + 0.24 * progress})`;
          g.fill("evenodd");
          oval(x, z, warn.inner, "#9df5ce", true);
          g.beginPath();
          g.ellipse(
            a.x,
            a.y,
            radius * k,
            radius * k * 0.74,
            0,
            -Math.PI / 2,
            Math.PI * (2 * progress - 0.5),
          );
          g.strokeStyle = "#fff1bd";
          g.stroke();
        } else oval(x + dx, z + dz, radius * progress, "#ffc2a8", true);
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
      if (e.boss) text(e.x, e.z - 0.42 * scale, "♛", "#ffcf78", 0.54 * scale);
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
    text(
      s.p.x,
      s.p.z + 0.19,
      s.p.role === "lumi" ? "✦" : s.p.role === "rook" ? "⚙" : "▲",
      "#173e49",
      0.6,
    );
    if (s.p.stats.comet && s.p.dash && s.phase === "play")
      oval(s.p.x, s.p.z, s.p.stats.comet, "#ffc6e6", true);
    if (s.p.swing) oval(s.p.x, s.p.z, s.p.stats.reach * 0.75, "#a7edcc", true);
    if (s.note) text(s.p.x + 0.53, s.p.z, "♫", "#ffd074", 0.75, 0.65);
    if (s.lit === route.length) {
      const x = (1 - s.train) ** 2 * 20;
      const a = project(x - 4, -7.4);
      g.fillStyle = tramPaint ? hex(tramPaint.body) : "#bf693a";
      g.fillRect(a.x, a.y, 8 * k, 1.36 * k);
      g.fillStyle = tramPaint ? hex(tramPaint.roof) : "#205259";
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
  return {
    render,
    project,
    mode: "paper",
    paint(scheme) {
      tramPaint = scheme;
    },
  };
}

// Scenery uses floor coordinates throughout. Only the muted tile print goes on
// the playfield; the taller silhouettes frame it above and below the tracks.
function patch(g, color, points) {
  g.fillStyle = color;
  g.beginPath();
  for (const [x, z] of points) g.lineTo(x, z);
  g.fill();
}
function dot(g, color, x, z, w, h = w) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, z, w, h, 0, 0, Math.PI * 2);
  g.fill();
}
function star(g, color, x, z, r) {
  const d = 0.2 * r;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, z - r);
  g.lineTo(x + d, z - d);
  g.lineTo(x + r * 0.75, z);
  g.lineTo(x + d, z + d);
  g.lineTo(x, z + r);
  g.lineTo(x - d, z + d);
  g.lineTo(x - r * 0.75, z);
  g.lineTo(x - d, z - d);
  g.fill();
}

// Shared with the 3D floor decal: no bright coins, closed rings or warning colors.
export function drawSkyTiles(g, scenery) {
  g.save();
  if (scenery === "kites") {
    for (const [x, z, scale, tilt] of [
      [-0.35, -1.55, 1, 0.36],
      [6.9, 1.96, 0.7, 1.38],
    ]) {
      g.save();
      g.translate(x, z);
      g.scale(scale, scale);
      g.rotate(tilt);
      const top = [0, -1.64],
        bottom = [0, 2.14];
      for (const side of [-1, 1]) {
        const wing = [side * 1.47, 0];
        patch(g, side < 0 ? "#50827c" : "#447478", [top, wing, [0, 0]]);
        patch(g, side < 0 ? "#3a7174" : "#57817b", [bottom, wing, [0, 0]]);
      }
      g.strokeStyle = "#64918a";
      g.lineWidth = 0.055;
      g.beginPath();
      g.moveTo(...bottom);
      g.bezierCurveTo(0, 3.8, 2.3, 3.1, 2.3, 4.9);
      g.stroke();
      for (const [u, v] of [
        [0.23, 2.82],
        [1.06, 3.37],
        [1.98, 3.94],
      ])
        for (const side of [-1, 1])
          patch(g, "#638b83", [
            [u, v],
            [u + 0.28 * side, v - 0.19],
            [u + 0.25 * side, v + 0.18],
          ]);
      g.restore();
    }
  } else {
    // Two of Orbit’s fish constellations, facing the northern star.
    const fish = [
      [-1.65, -0.64],
      [-0.6, 0],
      [0.4, -0.78],
      [1.62, 0],
      [0.4, 0.78],
      [-0.6, 0],
      [-1.65, 0.64],
      [-1.65, -0.64],
    ];
    for (const sign of [-1, 1]) {
      g.save();
      g.translate(3.53 * sign, -3.18);
      g.scale(-sign, 1);
      g.strokeStyle = "#50547e";
      g.lineWidth = 0.055;
      g.beginPath();
      for (const p of fish) g.lineTo(...p);
      g.stroke();
      for (const p of fish) star(g, "#7076a2", ...p, 0.19);
      dot(g, "#8789ae", 0.92, -0.06, 0.08);
      g.restore();
    }
    star(g, "#414875", 0, 0.89, 1.95);
    star(g, "#5c608c", 0, 0.89, 0.97);
    for (let i = 0; i < 34; i++)
      star(
        g,
        "#63698f",
        ((i * 7.17) % 17) - 8.5,
        ((i * 2.33) % 8.4) - 4.2,
        i % 3 ? 0.09 : 0.17,
      );
  }
  g.restore();
}

function drawMarket(g) {
  const silk = ["#ef6672", "#39bcb9", "#ffaf57", "#a68de5"],
    cream = "#ffe9bf";
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    for (const i of [0, 1]) {
      const x = 2.23 + i * 3.62,
        fabric = silk[i + (side < 0 ? 0 : 2)];
      g.fillStyle = "#6d4149";
      g.fillRect(x - 1.64, -7.12, 3.28, 1.6);
      for (let j = -3; j <= 3; j++) {
        const u = x + 0.49 * j;
        g.fillStyle = j % 2 ? fabric : cream;
        g.fillRect(u - 0.25, -7.54 + 0.1 * Math.abs(j), 0.5, 0.78);
        patch(g, g.fillStyle, [
          [u - 0.25, -6.8],
          [u + 0.25, -6.8],
          [u, -6.27],
        ]);
        g.fillStyle = silk[(j + 4 + i) % 4];
        g.fillRect(u - 0.15, -6.04, 0.3, 0.38);
        dot(g, cream, u, -6.04, 0.19, 0.08);
      }
    }
    const dye = silk[side < 0 ? 0 : 1];
    g.fillStyle = "#dfa660";
    g.fillRect(3.6, 5.82, 0.09, 2.94);
    dot(g, cream, 3.65, 5.82, 0.13);
    for (const fin of [-1, 1])
      patch(g, fin < 0 ? dye : silk[2], [
        [6, 6.57],
        [7.35, 6.57 + fin * 0.72],
        [8.86, 6.57 + fin * 0.35],
        [7.3, 6.57 + fin * 0.29],
      ]);
    dot(g, dye, 5.14, 6.57, 1.56, 0.69);
    dot(g, cream, 3.87, 6.57, 0.11, 0.51);
    dot(g, cream, 4.45, 6.41, 0.24);
    dot(g, "#25243d", 4.45, 6.41, 0.13);
    for (const x of [5, 5.46, 5.92])
      patch(g, cream, [
        [x, 6.26],
        [x + 0.19, 6.57],
        [x, 6.88],
        [x - 0.15, 6.57],
      ]);
    g.restore();
  }
}

function drawObservatory(g) {
  const blue = "#5968bf",
    brass = "#e2ab62",
    glass = "#a4e8ff";
  for (let i = 0; i < 110; i++) {
    const z = (i % 2 ? 1 : -1) * (5.75 + ((i * 2.77) % 13));
    star(
      g,
      i % 3 ? "#bfbaff" : brass,
      ((i * 7.29) % 26) - 13,
      z,
      i % 5 ? 0.1 : 0.21,
    );
  }
  for (const x of [-5.9, 5.9]) {
    g.fillStyle = blue;
    g.beginPath();
    g.ellipse(x, -6.22, 1.75, 1.55, 0, Math.PI, Math.PI * 2);
    g.fill();
    g.fillStyle = brass;
    g.fillRect(x - 1.9, -6.33, 3.8, 0.18);
    g.fillRect(x - 1.77, -6.15, 3.54, 0.61);
    for (let j = -3; j <= 3; j++) {
      g.fillStyle = "#2a2b57";
      g.fillRect(x + j * 0.48 - 0.1, -6.07, 0.2, 0.38);
    }
    star(g, glass, x, -7.82, 0.35);
  }
  dot(g, blue, -5.3, 6.72, 0.85, 1.08);
  g.beginPath();
  g.ellipse(-5.3, 6.72, 1.81, 0.42, -0.32, 0, Math.PI * 2);
  g.strokeStyle = brass;
  g.lineWidth = 0.1;
  g.stroke();
  dot(g, glass, -3.63, 6.18, 0.21);
  g.translate(5.2, 6.72);
  for (const i of [-1, 0, 1])
    patch(g, brass, [
      [-0.13, 0],
      [0.13, 0],
      [i * 0.86 + 0.08, 1.76],
      [i * 0.86 - 0.08, 1.76],
    ]);
  g.rotate(0.43);
  g.fillStyle = brass;
  g.fillRect(-1.36, -0.38, 2.8, 0.76);
  g.fillStyle = blue;
  g.fillRect(-1.29, -0.5, 1.17, 1);
  g.fillRect(1.44, -0.19, 0.51, 0.38);
  dot(g, brass, -1.34, 0, 0.27, 0.59);
  dot(g, glass, -1.4, 0, 0.16, 0.45);
  dot(g, "#825440", 0, 0.27, 0.21);
}
