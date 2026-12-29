import {
  W,
  H,
  R,
  TABLES,
  BANDS,
  FLAVORS,
  FOILS,
  STAR_R,
  starsFor,
} from "./table.js";
import { seaLayer } from "./ocean.js";
const TAU = Math.PI * 2;
function disk(g, x, y, r, fill, stroke = null, lw = 0.02) {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    g.stroke();
  }
}
function label(g, t, x, y, size, color, face = "bold") {
  g.fillStyle = color;
  g.font = `${face} ${size}px Georgia,serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
export function fitCanvas(canvas, w, h, ratio) {
  canvas.width = Math.max(1, Math.round(w * ratio));
  canvas.height = Math.max(1, Math.round(h * ratio));
  const g = canvas.getContext("2d");
  g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  return g;
}
function coaster(g, x, y) {
  const outer = BANDS[2].r;
  disk(g, x + 0.055, y + 0.1, outer + 0.05, "#65432366");
  disk(g, x, y, outer + 0.045, "#ad6c42", "#805535", 0.025);
  disk(g, x, y, outer, "#efe1ad");
  for (let i = 0; i < 52; i++) {
    const a = (i / 52) * TAU;
    g.strokeStyle = "#baad7a";
    g.lineWidth = 0.014;
    g.beginPath();
    g.moveTo(
      x + Math.cos(a) * (outer - 0.05),
      y + Math.sin(a) * (outer - 0.05),
    );
    g.lineTo(
      x + Math.cos(a) * (outer - 0.12),
      y + Math.sin(a) * (outer - 0.12),
    );
    g.stroke();
  }
  disk(g, x, y, BANDS[1].r, "#32736b", "#255a52", 0.018);
  disk(g, x, y, BANDS[0].r, "#bd4c36", "#fff2bc", 0.035);
  label(g, "5", x, y + 0.012, 0.31, "#fff6df");
  label(g, "3", x + 0.635, y, 0.205, "#f2ebca");
  label(g, "1", x + 1.06, y, 0.2, "#634b36");
  label(g, "COASTER CLUB", x, y + 0.995, 0.128, "#6f543e");
}
function clutter(g, o) {
  g.save();
  g.translate(o.x, o.y);
  g.rotate(o.angle || 0);
  if (o.kind === "sugar") {
    g.fillStyle = "#714b3966";
    g.fillRect(-o.hx + 0.04, -o.hy + 0.07, 2 * o.hx, 2 * o.hy);
    g.fillStyle = "#e9d8bb";
    g.fillRect(-o.hx, -o.hy, 2 * o.hx, 2 * o.hy);
    g.fillStyle = "#ac3b31";
    g.fillRect(-o.hx + 0.1, -o.hy, 0.08, 2 * o.hy);
    g.fillRect(o.hx - 0.18, -o.hy, 0.08, 2 * o.hy);
    label(g, "SUGAR", 0, 0.008, 0.13, "#7c3e30");
  } else if (o.kind === "pop") {
    const r = o.r;
    g.shadowColor = "#ff6845";
    g.shadowBlur = 12;
    disk(g, 0, 0, r, "#991d2d", "#ffe5ae", 0.035);
    g.shadowBlur = 0;
    disk(g, 0, 0, r * 0.83, "#ff674e", "#761f29", 0.055);
    disk(g, 0, 0, r * 0.63, "#bd3030", "#ffb46d", 0.02);
    label(g, "POP", 0, 0.01, r * 0.48, "#fff1cb", "italic bold");
    for (let j = 0; j < 8; j++) {
      g.rotate(TAU / 8);
      disk(g, 0, r * 0.87, 0.023, "#fff0bb");
    }
  } else if (o.kind === "coffee") {
    const r = o.r;
    disk(g, 0.045, 0.1, r + 0.012, "#674c3270");
    disk(g, 0, 0, r, "#dedbc0", "#6c6049");
    disk(g, 0, 0, r * 0.87, "#faf1cb");
    disk(g, 0, 0, r * 0.75, "#42312b");
    g.strokeStyle = "#be8b51";
    g.lineWidth = 0.034;
    g.beginPath();
    g.arc(-0.025, -0.02, r * 0.6, 3.2, 6);
    g.stroke();
    g.strokeStyle = "#ddc29a";
    g.beginPath();
    g.arc(0.02, 0.015, r * 0.3, 0.2, 3.68);
    g.stroke();
  } else {
    const r = o.r;
    disk(g, 0.04, 0.09, r, "#61422e60");
    disk(g, 0, 0, r, "#81433c", "#654733");
    disk(g, 0, -0.015, r * 0.91, "#ede2c3");
    g.save();
    g.beginPath();
    g.arc(0, -0.015, r * 0.86, 0, TAU);
    g.clip();
    for (let i = -3; i <= 3; i++) {
      g.fillStyle = "#b849455e";
      g.fillRect(i * 0.16, -r, 0.08, 2 * r);
      g.fillRect(-r, i * 0.16, 2 * r, 0.08);
    }
    g.restore();
    disk(g, 0, 0, r * 0.45, "#fff0c6");
    label(g, "JAM", 0, 0, 0.13, "#8a4236");
  }
  g.restore();
}
export function paintTable(g, layout, bay) {
  const t = TABLES[layout];
  g.clearRect(0, 0, W, H);
  if (t.stars) {
    g.fillStyle = "#082438";
    g.fillRect(0, 0, W, H);
    if (bay.complete && bay.naturalWidth) g.drawImage(bay, 0, 0, W, H);
    g.fillStyle = "#031d303d";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "#d59a56";
    g.lineWidth = 0.046;
    g.strokeRect(0.045, 0.045, W - 0.09, H - 0.09);
    g.strokeStyle = "#ffe8ad83";
    g.lineWidth = 0.012;
    g.strokeRect(0.12, 0.12, W - 0.24, H - 0.24);
    g.strokeStyle = "#f6cc9677";
    g.setLineDash([0.06, 0.1]);
    g.lineWidth = 0.025;
    g.beginPath();
    g.moveTo(0.35, 7.55);
    g.lineTo(W - 0.35, 7.55);
    g.stroke();
    g.setLineDash([]);
    g.save();
    g.shadowColor = "#f3b65f99";
    g.shadowBlur = 24;
    disk(g, ...t.goal, BANDS[2].r + 0.075, "#184457", "#f2c678", 0.035);
    g.restore();
    coaster(g, ...t.goal);
    for (const o of t.obstacles) clutter(g, o);
    return;
  }
  const wash = g.createLinearGradient(0, 0, W, H);
  wash.addColorStop(0, "#f3cd91");
  wash.addColorStop(0.46, "#e5b978");
  wash.addColorStop(1, "#d7a36a");
  g.fillStyle = wash;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 66; i++) {
    let y = (i * 1.713) % H;
    g.strokeStyle = i % 3 ? "#ad793419" : "#fff2c83c";
    g.lineWidth = i % 3 ? 0.012 : 0.022;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(
      W * 0.25,
      y + 0.08 * Math.sin(i),
      W * 0.68,
      y - 0.12 * Math.cos(i),
      W,
      y + 0.065,
    );
    g.stroke();
  }
  for (const y of [2.98, 6.02]) {
    g.fillStyle = "#a67d5045";
    g.fillRect(0, y, W, 0.025);
  }
  g.strokeStyle = "#764c33";
  g.lineWidth = 0.13;
  g.strokeRect(0.045, 0.045, W - 0.09, H - 0.09);
  g.strokeStyle = "#fff0bb";
  g.lineWidth = 0.025;
  g.strokeRect(0.13, 0.13, W - 0.26, H - 0.26);
  for (const x of [0.22, W - 0.22])
    for (const y of [0.22, H - 0.22]) {
      disk(g, x, y, 0.055, "#94764b");
      g.strokeStyle = "#dfc084";
      g.lineWidth = 0.018;
      g.beginPath();
      g.moveTo(x - 0.026, y + 0.02);
      g.lineTo(x + 0.026, y - 0.02);
      g.stroke();
    }
  g.setLineDash([0.12, 0.11]);
  g.strokeStyle = "#936b4766";
  g.lineWidth = 0.02;
  g.beginPath();
  g.moveTo(0.4, 7.55);
  g.lineTo(W - 0.4, 7.55);
  g.stroke();
  g.setLineDash([]);
  label(g, "SODA  •  SOCIAL", W / 2, 8.5, 0.2, "#805e40", "bold italic");
  label(
    g,
    "EST.   01     /     FLICK   FROM   ANYWHERE",
    W / 2,
    8.77,
    0.083,
    "#70553a",
  );
  coaster(g, ...t.goal);
  for (const o of t.obstacles) clutter(g, o);
}
export function scallop(g, r) {
  g.beginPath();
  for (let i = 0; i <= 88; i++) {
    const a = (i / 88) * TAU,
      v = r * (i % 4 === 0 || i % 4 === 1 ? 1 : 0.91);
    const x = Math.cos(a) * v,
      y = Math.sin(a) * v;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.closePath();
}
export function cap2d(g, x, y, i, spin = 0) {
  const f = FLAVORS[i];
  g.save();
  g.translate(x, y);
  g.rotate(spin);
  scallop(g, R);
  g.fillStyle = "#eee4c4";
  g.fill();
  g.strokeStyle = "#625441";
  g.lineWidth = 0.017;
  g.stroke();
  disk(g, 0, 0, R * 0.83, f.ink, f.foil, 0.022);
  disk(g, 0, 0, R * 0.63, f.ink, "#ffe7ac", 0.012);
  label(g, String(i + 1), 0, 0.008, 0.23, "#fff2c4", "italic bold");
  g.restore();
}
export function shadows(g, caps) {
  for (const [x, y] of caps)
    disk(g, x + 0.025, y + 0.054, R * 0.97, "#533f315e");
}
function star(g, x, y, r, color) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const t = (i * TAU) / 10,
      length = r * (i % 2 ? 0.53 : 1);
    const u = x + Math.sin(t) * length,
      v = y - Math.cos(t) * length;
    i ? g.lineTo(u, v) : g.moveTo(u, v);
  }
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = "#fff2b4";
  g.lineWidth = 0.024;
  g.lineJoin = "round";
  g.stroke();
}
function sky(g, stars, owners, pickups, elapsed, reduced) {
  stars.forEach(([x, y], i) => {
    if (owners[i] >= 0) return;
    const hit = pickups.find((p) => p.star === i && p.at <= elapsed);
    g.save();
    if (!hit) {
      g.shadowColor = "#ff9c22";
      g.shadowBlur = 14;
      disk(g, x, y, STAR_R + 0.035, "#8a4d13", "#ffe09a", 0.025);
      g.shadowBlur = 0;
      disk(g, x, y, STAR_R, "#ad5a11", "#f5ac27", 0.022);
      star(g, x, y, STAR_R * 0.91, "#ffdb53");
    } else if (!reduced) {
      const k = Math.min(1, (elapsed - hit.at) / 385);
      g.globalAlpha = 1 - k;
      disk(g, x, y, 0.28 + k * 0.46, "transparent", "#ffda79", 0.055 * (1 - k));
      for (let j = 0; j < 8; j++) {
        const a = (TAU * j) / 8,
          r = 0.34 + k * (j % 2 ? 0.49 : 0.77);
        disk(
          g,
          x + Math.sin(a) * r,
          y + Math.cos(a) * r,
          0.053 * (1 - k),
          j % 2 ? "#ffc94c" : "#fff8c3",
        );
      }
    }
    g.restore();
  });
}
function range(g, caps, active, target, night) {
  const [x, y] = caps[active],
    dx = target.x - x,
    dy = target.y - y;
  const length = Math.hypot(dx, dy);
  if (length < R * 1.25) return;
  const c = night ? "#a4fff2" : "#114c4b";
  g.save();
  g.lineCap = "round";
  for (let d = 0.45; d < length - R; d += 0.19) {
    disk(
      g,
      x + (dx * d) / length,
      y + (dy * d) / length,
      0.044,
      c,
      "#082c38",
      0.01,
    );
  }
  disk(g, target.x, target.y, R, "#0a394444", "#0c2a34", 0.082);
  disk(
    g,
    target.x,
    target.y,
    R,
    "transparent",
    target.contact === "boss" ? "#ffd960" : target.blocked ? "#ff895f" : c,
    0.044,
  );
  if (target.blocked) {
    disk(g, target.x, target.y, R - 0.024, "#0c2a34");
    label(
      g,
      target.contact === "boss" ? "✦" : "×",
      target.x,
      target.y + 0.015,
      0.3,
      target.contact === "boss" ? "#ffdc74" : "#fff4cd",
    );
  }
  g.restore();
}
export function overlay(
  g,
  {
    caps,
    active,
    mine,
    angle,
    power,
    drag,
    firstAim,
    drawCaps,
    spin,
    trail,
    rollingSeat,
    ocean,
    party,
    layout,
    owners,
    foils,
    pickups,
    elapsed,
    reduced,
    target,
  },
) {
  const t = TABLES[layout];
  g.clearRect(0, 0, W, H);
  if (t.stars)
    sky(g, starsFor(layout, party), owners, pickups, elapsed, reduced);
  if (ocean)
    seaLayer(g, { ...ocean, table: t, elapsed, reduced }, clutter, label);
  if (target) range(g, caps, active, target, t.stars || t.boss);
  if (trail?.length > 1) {
    const finish = FOILS[foils[rollingSeat]];
    const ink = ocean?.skill === "burst" ? "#ffe673" : finish?.ink;
    g.save();
    if (ink) {
      g.shadowColor = ink;
      g.shadowBlur = 12;
    }
    g.lineCap = "round";
    for (let i = 1; i < trail.length; i++) {
      const k = i / trail.length;
      g.globalAlpha = k;
      g.strokeStyle =
        finish?.sea && ocean?.skill !== "burst"
          ? ["#ffe7ff", "#7beafa", "#ffc5ee"][i % 3]
          : ink || "#fff3bd";
      g.lineWidth = (ink ? 0.19 : 0.095) * k;
      g.beginPath();
      g.moveTo(...trail[i - 1]);
      g.lineTo(...trail[i]);
      g.stroke();
    }
    g.restore();
  }
  for (const [i, point] of caps.entries()) {
    const f = FOILS[foils[ocean ? rollingSeat : i]];
    if (!f?.ink) continue;
    g.save();
    g.shadowColor = f.ink;
    g.shadowBlur = 15;
    if (f.sea) {
      const grad = g.createLinearGradient(
        point[0] - R,
        point[1],
        point[0] + R,
        point[1],
      );
      grad.addColorStop(0, "#70f3f5");
      grad.addColorStop(0.55, "#fffbd7");
      grad.addColorStop(1, "#ff91dd");
      disk(g, ...point, R + 0.022, "transparent", grad, 0.065);
    } else disk(g, ...point, R + 0.018, "transparent", f.ink, 0.049);
    g.shadowBlur = 0;
    for (let j = 0; j < 4; j++) {
      const angle = (spin[i] || 0) + (TAU * j) / 4;
      disk(
        g,
        point[0] + Math.cos(angle) * (R + 0.03),
        point[1] + Math.sin(angle) * (R + 0.03),
        0.031,
        "#fff4ca",
      );
    }
    g.restore();
  }
  if (drawCaps) {
    shadows(g, caps);
    caps.forEach(([x, y], i) =>
      cap2d(g, x, y, ocean ? rollingSeat : i, spin[i] || 0),
    );
  }
  if (active < 0 || !caps[active]) return;
  const [x, y] = caps[active];
  g.beginPath();
  g.arc(x, y, R + 0.074, 0, TAU);
  g.strokeStyle = mine
    ? t.stars || t.boss
      ? "#8cf5e0"
      : "#104f49"
    : "#fff3cc";
  g.lineWidth = 0.041;
  g.stroke();
  if (!mine) return;
  if (firstAim && !drag && !ocean) {
    const bx = Math.max(0.68, Math.min(W - 0.68, x)),
      by = Math.min(H - 0.42, y + 0.52);
    g.fillStyle = "#20443c";
    g.fillRect(bx - 0.6, by - 0.145, 1.2, 0.32);
    label(g, `YOUR CAP ${active + 1}`, bx, by + 0.025, 0.17, "#fff1cc");
  }
  if (!target) {
    const dx = Math.sin(angle),
      dy = -Math.cos(angle),
      length = 0.48 + power * 1.33,
      ex = x + dx * length,
      ey = y + dy * length;
    g.strokeStyle = t.stars || t.boss ? "#abfce9" : "#163d38";
    g.lineWidth = 0.051;
    g.setLineDash([0.085, 0.085]);
    g.beginPath();
    g.moveTo(x + dx * (R + 0.1), y + dy * (R + 0.1));
    g.lineTo(ex, ey);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = t.stars || t.boss ? "#abfce9" : "#163d38";
    g.beginPath();
    g.moveTo(ex + dx * 0.12, ey + dy * 0.12);
    g.lineTo(ex - dx * 0.07 + dy * 0.115, ey - dy * 0.07 - dx * 0.115);
    g.lineTo(ex - dx * 0.07 - dy * 0.115, ey - dy * 0.07 + dx * 0.115);
    g.closePath();
    g.fill();
  }
  if (drag) {
    g.lineWidth = 0.06;
    g.strokeStyle = t.stars || t.boss ? "#ffd877" : "#a3432d";
    g.beginPath();
    g.arc(x, y, R + 0.15, -Math.PI / 2, -Math.PI / 2 + power * TAU);
    g.stroke();
  }
}
