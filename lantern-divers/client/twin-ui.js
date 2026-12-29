import { bridges, posts, flightStats } from "./shared/twins.js";
import { text, show, announce } from "./hud.js";
const $ = (id) => document.getElementById(id),
  gold = "#ffcf82",
  ice = "#8ef2ff",
  ink = "#0b3042";
const diver = (i) => `D${i + 1}`;
export function twinStatus(t, s, event, sound) {
  if (!s) {
    text(
      "twin-tease",
      t.total
        ? `Moon moth · ${t.total} flight${t.total === 1 ? "" : "s"} completed`
        : "Light three arches · meet a moon moth",
    );
    text("twin-mark", t.total ? `${t.best}/3` : "NEW");
  }
  const active = t.pinned && s?.phase === "dive" && !s.quest;
  const on =
    active &&
    s.crew.find((m) => m.slot === s.you).air >= 25 &&
    !$("stage").hasAttribute("data-lens");
  show("twin-track", on && !t.done);
  if (!on) return;
  for (const i of [0, 1]) {
    const el = $(i ? "moon-status" : "sun-status"),
      who = t.lit[i];
    text(
      el.id,
      `${posts[i]} ${who == null ? "○" : who === s.you ? "✓ You" : `✓ ${diver(who)}`}`,
    );
    if (el.dataset.lit !== String(who != null))
      el.dataset.lit = String(who != null);
  }
  text("arch-status", t.open ? "✦ Cross ✦" : "· · ·");
  if (!event.twin) return;
  const { kind, by, bridge, side } = event.twin;
  const who = by === s.you ? "You" : `Diver ${by + 1}`;
  if (kind === "post")
    announce(`${who} lit ${posts[side]}. Answer at ${posts[1 - side]}.`);
  if (kind === "link")
    announce(
      `${t.lit[0] !== t.lit[1] ? "Duet! " : ""}${bridge.name} is open. Swim through the arch.`,
    );
  if (kind === "cross")
    announce(`${who} crossed ${bridge.name}. Next: ${t.current.name}.`);
  if (kind === "finish") announce("Moon moth awakened! Open your flight card.");
  sound.cue(kind === "finish" ? "bank" : "gate");
}

// A diagram of the real three crossings: left and right are the two beacon
// owners and the number on the spine is the diver who crossed. No names or
// room IDs are collected. Every participant prints the same diagram.
export function flightCard(canvas, rows) {
  const c = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  const sky = c.createRadialGradient(w / 2, 400, 20, w / 2, 490, 680);
  sky.addColorStop(0, "#125365");
  sky.addColorStop(1, "#031329");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const word = (str, x, y, size, color, font = "monospace") => {
    c.fillStyle = color;
    c.font = `${size}px ${font}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(str, x, y);
  };
  const star = (x, y, r, fill) => {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(x, y - r);
    c.lineTo(x + r * 0.62, y);
    c.lineTo(x, y + r);
    c.lineTo(x - r * 0.62, y);
    c.fill();
  };
  c.lineWidth = 2;
  c.strokeStyle = "#89c7c688";
  c.strokeRect(28, 28, w - 56, h - 56);
  for (let i = 0; i < 124; i++)
    star(
      50 + ((i * 353) % 1100),
      42 + ((i * i * 31) % 798),
      1 + (i % 5),
      i % 4 ? "#9dd0dd55" : "#ffe4a486",
    );
  word("T I D E G L A S S   /   F L I G H T   R E C O R D", 600, 82, 22, ice);
  word("Twin Lights", 600, 147, 78, "#fff3cf", "Georgia, serif");
  word(flightStats(rows), 600, 219, 22, gold);
  const span = [410, 330, 235];
  c.lineWidth = 4;
  for (const [side, col] of [
    [-1, gold],
    [1, ice],
  ]) {
    c.save();
    c.translate(600, 0);
    c.scale(side, 1);
    c.fillStyle = col + "21";
    c.strokeStyle = col + "a1";
    c.beginPath();
    c.moveTo(0, 418);
    c.quadraticCurveTo(182, 272, 472, 272);
    c.quadraticCurveTo(460, 423, 304, 473);
    c.quadraticCurveTo(398, 584, 190, 740);
    c.quadraticCurveTo(26, 650, 0, 495);
    c.closePath();
    c.fill();
    c.stroke();
    for (let i = 0; i < 3; i++) {
      const y = 352 + i * 145;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(span[i], y);
      c.lineTo(0, 490);
      c.stroke();
    }
    c.restore();
  }
  c.strokeStyle = "#ffefbf";
  c.beginPath();
  c.moveTo(600, 284);
  c.lineTo(600, 726);
  c.stroke();
  for (let i = 0; i < rows.length; i++) {
    const y = 352 + i * 145;
    for (const [j, x] of [600 - span[i], 600 + span[i], 600].entries()) {
      const col = [gold, ice, bridges[i].tint][j];
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, 34, 0, 2 * Math.PI);
      c.fill();
      word(diver(rows[i][j]), x, y, 31, ink);
    }
    c.fillStyle = "#0b3446";
    c.fillRect(474, y + 39, 252, 40);
    word(bridges[i].name, 600, y + 59, 31, "#ffedd0", "Georgia, serif");
  }
  word("SUN", 230, 790, 25, gold);
  word("ARCH CROSSING", 600, 790, 25, "#eee6ff");
  word("MOON", 970, 790, 25, ice);
  word("L A N T E R N   D I V E R S", 600, 830, 18, "#a4e4d9");
}
export function twinSheet(t) {
  const cards = bridges.map((b) => {
    const li = document.createElement("li"),
      label = document.createElement("b"),
      tag = document.createElement("span");
    label.textContent = b.name;
    li.append(label, tag);
    $("spans").append(li);
    return { li, tag };
  });
  let printed = null;
  function toggle() {
    text("moth-toggle", `Companion · ${t.worn ? "On" : "Off"}`);
    $("moth-toggle").setAttribute("aria-pressed", String(t.worn));
  }
  $("moth-toggle").onclick = () => {
    t.wear(!t.worn);
    toggle();
  };
  $("flight-save").onclick = () => {
    if (!t.last) return;
    const a = document.createElement("a");
    a.download = "lantern-divers-twin-lights.png";
    a.href = $("flight-card").toDataURL("image/png");
    a.click();
  };
  return (s, blocked) => {
    text(
      "twin-count",
      `${s.mode === "crew" ? `YOU · ${diver(s.you)}` : "SOLO"} / ${t.step} OF 3 ARCHES`,
    );
    text("twin-name", t.done ? "Moonrise" : t.current.name);
    text(
      "twin-tip",
      blocked
        ? "Finish your request or pause the timed route first."
        : t.describe(s),
    );
    const follow = $("twin-follow");
    if ((blocked || t.done) && document.activeElement === follow)
      $("twin-tab").focus({ preventScroll: true });
    follow.disabled = blocked;
    show("twin-follow", !t.done);
    show("twin-stop", t.pinned);
    text(
      "twin-follow",
      t.pinned
        ? "Face marker & dive"
        : t.step || t.lit.some((n) => n != null)
          ? "Resume Twin Lights"
          : "Follow Twin Lights",
    );
    cards.forEach(({ li, tag }, i) => {
      const row = t.rows[i],
        state = row ? "past" : i === t.step ? "next" : "later";
      if (li.dataset.span !== state) li.dataset.span = state;
      const caption = row
        ? `${diver(row[0])} + ${diver(row[1])} · ${diver(row[2])} crossed${row[0] !== row[1] ? " ★" : ""}`
        : i === t.step
          ? t.open
            ? "Ready to cross"
            : t.lit
                .map(
                  (who, j) => `${posts[j]} ${who == null ? "○" : diver(who)}`,
                )
                .join(" · ")
          : "Waiting";
      if (tag.textContent !== caption) tag.textContent = caption;
    });
    show("twin-memory", !!t.last);
    if (!t.last) return;
    if (printed !== t.last) {
      printed = t.last;
      flightCard($("flight-card"), printed);
      $("flight-card").setAttribute(
        "aria-label",
        printed
          .map(
            ([l, r, c], i) =>
              `${bridges[i].name}: Sun ${diver(l)}, Moon ${diver(r)}, ${diver(c)} crossed`,
          )
          .join(". "),
      );
      text(
        "twin-record",
        `Last flight below · ${t.total} completed · best ${t.best}/3 duets. A new dive starts a fresh flight.`,
      );
      toggle();
    }
  };
}
export function twinMap(t, c, point, circle, label) {
  const b = t.current;
  if (!b) return;
  const center = point(b.at);
  for (const [i, pos] of b.posts.entries()) {
    const p = point(pos),
      lit = t.lit[i] != null,
      color = i ? ice : gold;
    c.beginPath();
    c.moveTo(...p);
    c.lineTo(...center);
    c.strokeStyle = lit ? color : "#b4d7d479";
    c.stroke();
    circle(...p, 13, lit ? color : ink, color);
    label(lit ? "✓" : i ? "M" : "S", ...p, lit ? ink : color);
  }
  circle(...center, 14, ink, b.tint);
  label(t.open ? "✦" : "◇", ...center, b.tint);
}
