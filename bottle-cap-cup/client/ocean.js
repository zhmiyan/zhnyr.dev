import { W, H } from "./table.js";
import { BOSSES, field } from "./sea.js";

export const picture = (name) =>
  new URL(`./${name}.webp`, import.meta.url).href;
export function loadArt(refresh) {
  const art = {};
  for (const id of ["sea", ...BOSSES.map((t) => t.id)]) {
    const img = new Image();
    img.onload = refresh;
    img.src = picture(id);
    art[id] = img;
  }
  return art;
}
function ring(g, x, y, r, fill, line, w = 0.035) {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  if (line) {
    g.lineWidth = w;
    g.strokeStyle = line;
    g.stroke();
  }
}
export function water(g, img) {
  g.save();
  g.fillStyle = "#105163";
  g.fillRect(0, 0, W, H);
  if (img.complete && img.naturalWidth) g.drawImage(img, 0, 0, W, H);
  g.strokeStyle = "#f7d995";
  g.lineWidth = 0.04;
  g.strokeRect(0.06, 0.06, W - 0.12, H - 0.12);
  g.strokeStyle = "#123544";
  g.lineWidth = 0.035;
  g.strokeRect(0.1, 0.1, W - 0.2, H - 0.2);
  g.restore();
}
// The only animated frames are those in a shot or its replay.
export function seaLayer(
  g,
  { table, raid, art, elapsed, hit, skill, reduced, done },
  clutter,
  label,
) {
  const [boss, ...solids] = field(table, raid.shots - Number(done), skill);
  const { x, y, r } = boss;
  const struck = hit && elapsed >= hit.at,
    progress = struck ? Math.min(1, (elapsed - hit.at) / 440) : 0;
  g.save();
  for (const o of solids) {
    if (o.kind === "pop") {
      clutter(g, o);
      continue;
    }
    ring(g, o.x, o.y + 0.07, o.r, "#03233099");
    ring(g, o.x, o.y, o.r, "#151932", "#ffcfc4");
    ring(g, o.x - 0.04, o.y - 0.06, o.r * 0.77, "#342543", "#835486", 0.018);
    ring(g, o.x - 0.15, o.y - 0.18, o.r * 0.21, "#ffe3dc");
    ring(g, o.x + 0.22, o.y + 0.12, o.r * 0.09, "#a77cae");
  }
  // Wavelets show the target's exact collision boundary.
  const color = table.armor ? "#ffcc4b" : "#fff2c7";
  ring(g, x, y + 0.08, r, "#012737a8");
  ring(g, x, y, r, "#0d445e9a", color, 0.043);
  g.save();
  g.setLineDash([0.1, 0.12]);
  ring(g, x, y, r + 0.115, "transparent", color, 0.023);
  g.restore();
  const img = art[table.id];
  g.save();
  g.translate(x, y);
  if (done && raid.hp === 0) g.rotate(-0.24);
  if (struck && !reduced) {
    const k = Math.sin(progress * Math.PI);
    g.rotate(Math.sin(progress * 18) * 0.12 * k);
    g.scale(1 + 0.11 * k, 1 - 0.13 * k);
  }
  if (img.complete && img.naturalWidth)
    g.drawImage(img, -r * 1.07, -r * 1.07, 2.14 * r, 2.14 * r);
  else label(g, table.name, 0, 0, 0.24, "#fff1c9");
  g.restore();
  if (struck) {
    if (!reduced) {
      g.globalAlpha = 1 - progress;
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          d = r + 0.18 + progress * (i % 2 ? 0.74 : 0.47);
        ring(
          g,
          x + Math.cos(a) * d,
          y + Math.sin(a) * d,
          0.06 * (1 - progress),
          i % 2 ? "#ffdc7a" : "#85f2ff",
        );
      }
      g.globalAlpha = 1;
    }
    const dy = y - r - 0.58 - (reduced ? 0 : 0.2 * progress);
    g.fillStyle = "#0a2333";
    g.fillRect(x - 1.25, dy - 0.26, 2.5, 0.52);
    label(
      g,
      `${skill === "burst" ? "BURST" : hit.bank ? "BANK" : "HIT"}  −${hit.damage}`,
      x,
      dy + 0.02,
      0.32,
      "#fff0b0",
    );
  }
  if (!done) {
    const tint =
      skill === "burst" ? "#ffe275" : skill === "mend" ? "#a1ffd7" : "#ffefd3";
    ring(g, W / 2, 7.55, 0.43, "#032337aa", tint, 0.022);
    if (skill !== "plain") {
      ring(g, W / 2, 7.55, 0.52, "transparent", tint, 0.028);
      label(g, skill === "burst" ? "BURST" : "MEND", W / 2, 8.31, 0.21, tint);
    }
  }
  g.restore();
}

export function mark(g, spot, color) {
  const { x, y, seat } = spot;
  const u = Math.max(0.32, Math.min(W - 0.32, x)),
    v = y < 0.86 ? y + 0.55 : y - 0.55;
  g.save();
  ring(g, x, y, 0.235, "transparent", "#092c3e", 0.095);
  ring(g, x, y, 0.235, "transparent", "#fff9ca", 0.045);
  ring(g, u, v, 0.245, color, "#fff9ca", 0.034);
  g.font = "bold .235px monospace";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff";
  g.fillText("P" + (seat + 1), u, v + 0.014);
  g.restore();
}
