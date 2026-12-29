// The same shift is playable without WebGL; only projection and paint change.
import { partner, tracks, footprint } from "./paws.js";
import { radius as clubRadius } from "../game/club.js";
import { paperMachines } from "./workshop.js";
import { drawSand } from "./overtime.js";
import { illustrateLights } from "./fireflies.js";
import { garden, gardenTiles, drawGardens } from "./gardens.js";
import { postPose } from "./post.js";
import { passengerPose, drawPassenger } from "./passenger.js";
import { trustRadius } from "../game/rescue.js";
import { classes } from "../game/loadout.js";
import { warning, species } from "../game/bestiary.js";
const hex = (c) => "#" + c.toString(16).padStart(6, "0");
import { stationFor, edge } from "../game/station.js";
// Enlarge the short dimension like the WebGL camera. Project every marker and the floor print through one origin.
export function frameFor(w, h, x) {
  const tall = h > 1.45 * w;
  const k = Math.min(w / (tall ? 14.4 : 20.1), h / 11.8);
  const pan = tall ? Math.max(0, edge.x * k + 42 - w / 2) : 0;
  return { k, cx: w / 2 - (pan * x) / edge.x };
}
export function paperStage(host) {
  let tramPaint, ink;
  const prints = tracks(),
    still =
      globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ??
      true;
  const stamp = (x, z, r) => oval(x, z, r, ink);
  const c = document.createElement("canvas");
  host.replaceChildren(c);
  const g = c.getContext("2d");
  let w = 1,
    h = 1,
    k = 1,
    cx = 0,
    cy = 1;
  function size() {
    w = host.clientWidth;
    h = host.clientHeight;
    ({ k, cx } = frameFor(w, h, 0));
    cy = h * 0.52;
    c.width = w;
    c.height = h;
  }
  new ResizeObserver(size).observe(host);
  size();
  const project = (x, z, y = 0) => ({
    x: cx + x * k,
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
    ({ k, cx } = frameFor(w, h, s.p.x));
    const level = stationFor(s.line),
      route = level.route;
    g.fillStyle =
      garden(level.scenery) || level.scenery === "observatory"
        ? hex(level.sky)
        : "#182f3d";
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
    if (
      garden(level.scenery) ||
      ["kites", "observatory", "theatre", "airmail"].includes(level.scenery)
    ) {
      g.save();
      g.translate(cx, cy);
      g.scale(k, 0.74 * k);
      drawSkyTiles(g, level.scenery);
      if (level.scenery === "kites") drawMarket(g);
      else if (level.scenery === "theatre") drawCurtains(g);
      else if (level.scenery === "airmail") drawCloudpost(g);
      else if (garden(level.scenery)) drawGardens(g, level.scenery);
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
    if (ink)
      for (const step of prints(s)) footprint(step, s.clock, still, stamp);
    for (const [i, b] of route.entries()) {
      oval(b.x, b.z, 0.84, i < s.lit ? "#95edc6" : "#b78856");
      text(b.x, b.z + 0.22, b.mark, "#122f37", 0.5);
    }
    for (const e of level.sources) {
      oval(e.x, e.z, 0.68, "#e2ac61");
      text(e.x, e.z + 0.16, "♪", "#17333b", 0.64);
    }
    illustrateLights(s, still, oval, text);
    drawSand(s, oval, text);
    paperMachines(s, g, project, k, still);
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
    const mail = postPose(s);
    if (s.p.anchor && s.phase === "play") {
      const { x, z } = s.p.anchor;
      oval(x, z, 0.76, "#aeebff", true);
      text(x, z + 0.15, "↩", "#d4f6ff", 0.58);
    }
    if (mail) {
      const { box, at, state } = mail,
        carried = state !== "ready";
      const drop = project(box.x, box.z, 0.35),
        env = project(at.x + (carried ? -0.6 : 0), at.z, carried ? 0.95 : 0.38);
      oval(box.x, box.z, 1.13, "#85e8ff", true);
      g.save();
      g.translate(drop.x, drop.y);
      g.scale(k, k);
      g.fillStyle = "#122c41";
      g.fillRect(-0.48, -0.54, 0.96, 1.05);
      g.fillStyle = "#339dbe";
      g.fillRect(-0.42, -0.49, 0.84, 0.95);
      g.fillStyle = "#ffe5b8";
      g.fillRect(-0.47, 0.07, 0.94, 0.21);
      g.fillStyle = "#162636";
      g.fillRect(-0.33, -0.31, 0.66, 0.16);
      for (let i = -1; i <= 1; i++) {
        g.fillStyle = "#ba3654";
        g.fillRect(i * 0.3 - 0.07, 0.07, 0.14, 0.21);
      }
      g.restore();
      if (!carried) oval(at.x, at.z, 1.04, "#85e8ff", true);
      g.save();
      g.translate(env.x, env.y);
      const u = carried ? k * 0.62 : k;
      g.scale(u, u);
      g.fillStyle = "#19364b";
      g.fillRect(-0.6, -0.39, 1.2, 0.78);
      g.fillStyle = "#83d6eb";
      g.fillRect(-0.54, -0.33, 1.08, 0.66);
      patch(g, "#ffe7bc", [
        [-0.54, -0.33],
        [0, 0.08],
        [0.54, -0.33],
      ]);
      dot(g, "#d84a5f", 0, 0.03, 0.12);
      g.restore();
    }
    const friend = partner(s);
    if (friend?.point) {
      const { x, z } = friend.point;
      if (friend.mode === "leading") {
        oval(x, z, clubRadius, "#122d36", true);
        oval(x, z, clubRadius - 0.045, "#9bf2d5", true);
      }
      const pt = project(x, z, 0.46);
      drawPassenger(g, friend.pet, pt.x, pt.y, Math.max(19, k * 1.22));
    }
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
        oval(
          x + dx,
          z + dz,
          radius,
          warn.tracking ? "#ff86cf" : "#ff745d",
          true,
        );
        if (warn.tracking) oval(x, z, radius, "#ff86cf35");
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
      if (e.masked) {
        const a = project(e.x, e.z);
        g.save();
        g.translate(a.x, a.y);
        g.scale(k * scale, k * scale);
        for (const side of [-1, 1]) {
          g.save();
          g.scale(side, 1);
          patch(g, "#fff0c8", [
            [0, -0.12],
            [0.45, -0.28],
            [0.32, 0.09],
            [0.14, 0.15],
            [0, 0.07],
          ]);
          dot(g, "#372039", 0.19, -0.015, 0.092, 0.048);
          g.restore();
        }
        star(g, "#dd2554", 0, 0, 0.14);
        g.restore();
      } else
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
    if (s.p.riposte > 0) oval(s.p.x, s.p.z, 0.95, "#ff91c9", true);
    if (s.p.guard > 0 || s.p.haste > 0)
      oval(s.p.x, s.p.z, 0.7, "#fff1ba", true);
    oval(s.p.x, s.p.z, 0.48, hex(classes[s.p.role].color));
    text(
      s.p.x,
      s.p.z + 0.19,
      s.p.role === "mica"
        ? "✹"
        : s.p.role === "echo"
          ? "◇"
          : s.p.role === "fern"
            ? "✿"
            : s.p.role === "lumi"
              ? "✦"
              : s.p.role === "rook"
                ? "⚙"
                : s.p.role === "wren"
                  ? "✉"
                  : s.p.role === "vesper"
                    ? "◆"
                    : "▲",
      "#173e49",
      0.6,
    );
    if (s.p.stats.comet && s.p.dash && s.phase === "play")
      oval(s.p.x, s.p.z, s.p.stats.comet, "#ffc6e6", true);
    if (s.p.swing)
      oval(
        s.p.x,
        s.p.z,
        s.p.stats.reach * (s.p.stats.orbit ? 1 : 0.75),
        "#a7edcc",
        true,
      );
    if (s.note) text(s.p.x + 0.53, s.p.z, "♫", "#ffd074", 0.75, 0.65);
    if (s.phase === "boarding" || s.phase === "won" || s.lit === route.length) {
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
      if (friend?.mode === "riding") {
        const a = project(x - 1.75, -6.63);
        drawPassenger(g, friend.pet, a.x, a.y, Math.max(14, k * 0.74));
      }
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
    trail(job) {
      ink = job ? hex(job.color) : null;
    },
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
  if (garden(scenery)) gardenTiles(g, scenery);
  else if (scenery === "airmail") drawPostTiles(g);
  else if (scenery === "theatre") drawRoseglass(g);
  else if (scenery === "kites") {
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

// A pair of mirrored cat eyes in the parquetry. Keep the inlaid rays below the tells.
function drawRoseglass(g) {
  const trim = "#a56172";
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    for (let n = 0; n < 6; n++) {
      const h = n * 1.65 - 5;
      patch(g, "#644059", [
        [0, 0.5],
        [9, h],
        [9, h + 0.65],
      ]);
    }
    for (const z of [-4.2, 4.2]) {
      g.fillStyle = "#906071";
      g.fillRect(0, z, 8.8, 0.035);
      for (let i = 0.65; i < 9; i += 1.35) star(g, "#c4867e", i, z, 0.17);
    }
    patch(g, "#734157", [
      [0, -0.75],
      [1.8, -0.65],
      [3.75, -1.86],
      [3.21, 0.78],
      [1.8, 1.72],
      [0.74, 1.55],
      [0, 0.93],
    ]);
    patch(g, trim, [
      [0, -0.25],
      [1.45, -0.42],
      [3.75, -1.86],
      [2.6, 0.17],
      [1, 0.94],
      [0, 0.61],
    ]);
    patch(g, "#492e4b", [
      [0.5, 0.33],
      [1.05, 0.03],
      [2.22, -0.34],
      [1.68, 0.45],
      [1.03, 0.62],
    ]);
    star(g, "#bf8779", 1.27, 0.25, 0.21);
    for (const [x, z] of [
      [3.65, 2.85],
      [4.77, -3.09],
      [7.73, -0.18],
    ]) {
      for (let i = 0; i < 6; i++)
        dot(
          g,
          "#8d4e62",
          x + 0.3 * Math.sin((i * Math.PI) / 3),
          z + 0.3 * Math.cos((i * Math.PI) / 3),
          0.24,
        );
      dot(g, "#b67272", x, z, 0.22);
      star(g, "#63324d", x, z, 0.17);
    }
    g.restore();
  }
  star(g, "#bf8779", 0, 0.18, 0.48);
}
function drawCurtains(g) {
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    for (let i = 0; i < 5; i++) {
      const x = i * 0.41 + 8;
      patch(g, i % 2 ? "#781f4c" : "#bb3851", [
        [x - 0.38, -9],
        [x + 0.4, -9],
        [9.96, 0],
        [x + 0.9, 6],
        [x, 6],
        [9.34, 0],
      ]);
    }
    for (let i = 0; i < 4; i++)
      dot(g, "#ffd598", 9.51 + i * 0.13, -0.12, 0.085);
    for (let i = 0; i < 10; i++)
      dot(g, i % 2 ? "#efad69" : "#ffe4a2", 0.44 + i * 0.89, 5.33, 0.112);
    for (let i = 0; i < 5; i++) {
      dot(g, "#eda757", 1 + 2 * i, -8.22, 1.24, 1.2);
      dot(g, "#a52f54", 1 + 2 * i, -8.32, 1.24, 1.22);
      star(g, "#f1a268", 1 + 2 * i, -7.55, 0.17);
    }
    g.restore();
  }
}

// Airmail selvage, a dotted flight path and two folded paper planes, shared by both renderers.
function drawPostTiles(g) {
  for (const z of [-4.28, 4.28])
    for (let i = -13; i <= 13; i++) {
      const x = 0.66 * i;
      patch(g, i % 2 ? "#946072" : "#779baa", [
        [x - 0.2, z + 0.12],
        [x, z - 0.12],
        [x + 0.32, z - 0.12],
        [x + 0.12, z + 0.12],
      ]);
    }
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, side);
    for (let n = 0; n < 19; n++)
      dot(
        g,
        "#6790a0",
        -6.6 + n * 0.45,
        2.2 + 0.72 * Math.sin(n * 0.43),
        0.043,
      );
    g.translate(3.35, 2.44);
    g.rotate(-0.27);
    patch(g, "#527f94", [
      [-1.4, -1.03],
      [1.99, 0],
      [-0.67, 0.04],
    ]);
    patch(g, "#75a2b1", [
      [1.99, 0],
      [-1.19, 0.95],
      [-0.67, 0.04],
    ]);
    patch(g, "#366281", [
      [-0.67, 0.04],
      [-0.98, 0.39],
      [1.99, 0],
    ]);
    g.restore();
  }
}
function drawCloudpost(g) {
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    for (let j = 0; j < 10; j++) {
      const x = 0.7 + j * 1.1,
        z = 6.6 + Math.sin(j) * 0.3;
      dot(g, "#719caf", x, z, 1.18, 0.82);
      dot(g, "#aacbd2", x, z - 0.36, 1, 0.47);
    }
    for (let j = 0; j < 4; j++) {
      const x = 3 + j * 1.62;
      g.fillStyle = "#182c40";
      g.fillRect(x - 1, -8.2, 1.4, 2.1);
      g.fillStyle = j % 2 ? "#b85461" : "#518cac";
      g.fillRect(x - 0.91, -8.12, 1.23, 1.88);
      for (let r = 0; r < 3; r++) {
        g.fillStyle = "#193144";
        g.fillRect(x - 0.78, -7.82 + 0.57 * r, 1, 0.26);
        g.fillStyle = "#f8d3a7";
        g.fillRect(x - 0.73, -7.7 + 0.57 * r, 0.58, 0.13);
      }
    }
    for (const x of [1.15, 8.86]) {
      g.fillStyle = "#b55159";
      g.fillRect(x - 0.09, -8, 0.18, 2.7);
      for (let n = 0; n < 4; n++) {
        g.fillStyle = "#f0eacb";
        g.fillRect(x - 0.09, -7.75 + 0.62 * n, 0.18, 0.27);
      }
      dot(g, "#ffd789", x, -8, 0.22);
    }
    g.restore();
  }
}
