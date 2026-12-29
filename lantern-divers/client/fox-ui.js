import { den, shrines, score, windowAt } from "./shared/foxfire.js";
import { announce, show, text } from "./hud.js";
const $ = (id) => document.getElementById(id),
  seat = (n) => `D${n + 1}`;
const set = (node, key, value) => {
  if (node.dataset[key] !== String(value)) node.dataset[key] = value;
};
export function foxStatus(guide, s, event, sound) {
  const f = guide.fox;
  if (!s) {
    text(
      "fox-tease",
      f.total
        ? `Nori is home · Best ${f.best}/3 gold`
        : "Guide a lost tidefox home",
    );
    text("fox-mark", f.total ? "REPLAY" : "NEW");
  }
  const active =
    f.pinned &&
    s?.phase === "dive" &&
    !s.quest &&
    !$("stage").hasAttribute("data-lens") &&
    guide.buddy == null &&
    !guide.target(s).air;
  show("fox-track", active);
  if (!active) return;
  const el = $("fox-track"),
    act = f.action(s),
    clock = windowAt(s.now),
    bright = clock.bright && act === "Light";
  set(el, "ready", act || "swim");
  set(el, "leader", f.leader ?? "none");
  set(el, "gold", bright);
  set(el, "step", f.step);
  const near = act === "Light";
  show("fox-meter", near);
  if (near)
    $("fox-meter").lastElementChild.style.left = `${clock.phase * 100}%`;
  const who = f.done
    ? "Lantern Bay"
    : f.leader == null
      ? "Nori"
      : s.mode === "solo"
        ? "With you"
        : `${seat(f.leader)} leads`;
  text("fox-who", who);
  text(
    "fox-cue",
    f.done
      ? `${score(f.rows).gold}/3 gold · ${score(f.rows).relays} ${score(f.rows).relays === 1 ? "relay" : "relays"}`
      : near
        ? bright
          ? "★ Gold now!"
          : "Gold bonus"
        : act === "Wait"
          ? "Wait here"
          : act === "Call"
            ? "Call her"
            : f.leader == null
              ? "Follow the lights"
              : `${f.step}/3 lit`,
  );
  const r = event.fox;
  if (!r) return;
  if (r.kind === "safe") {
    announce(`Nori is safe at ${r.at.name}. Call her there.`);
    return;
  }
  const name = s.you === r.by ? "You" : seat(r.by);
  if (r.kind === "call") {
    announce(`${name} called Nori. Follow the lights to ${f.current.name}.`);
    return;
  }
  sound.cue(f.done ? "bank" : r.gold ? "discovery" : "gate");
  const award = [r.gold ? "★ Gold" : "Lit", r.relay ? "Relay" : ""]
    .filter(Boolean)
    .join(" · ");
  announce(
    f.done
      ? `Nori is home! Meet her in Pocket Reef.`
      : `${r.at.name} · ${award} · ${name} ${s.you === r.by ? "lead" : "leads"} to ${f.current.name}.`,
  );
}
export function foxMap(f, c, point, circle, label) {
  const stops = [den, ...shrines];
  c.save();
  c.lineWidth = 2;
  stops.forEach((a, i) => {
    if (!i) return;
    const prev = point(stops[i - 1].at);
    c.setLineDash(i <= f.step ? [] : [3, 5]);
    c.strokeStyle = i <= f.step ? "#ffca74" : "#a1d5c3a1";
    c.beginPath();
    c.moveTo(...prev);
    c.lineTo(...point(a.at));
    c.stroke();
  });
  c.setLineDash([]);
  stops.forEach((a, i) => {
    const [x, y] = point(a.at),
      lit = i <= f.step && (i > 0 || f.leader != null);
    if (f.current === a) circle(x, y, 17, null, "#ffe69e");
    circle(x, y, 11, lit ? "#ffd58e" : "#0c2738", a.color);
    label(i ? i : "N", x, y, lit ? "#103344" : "#fff2cd");
  });
  c.restore();
}
async function load(path) {
  const image = new Image();
  image.src = new URL(path, import.meta.url);
  await image.decode();
  return image;
}
function compose(card, rows, [bay, fox]) {
  const c = card.getContext("2d"),
    w = card.width,
    h = card.height,
    stats = score(rows);
  c.fillStyle = "#fcf0d4";
  c.fillRect(0, 0, w, h);
  c.save();
  c.beginPath();
  c.rect(24, 24, 1552, 716);
  c.clip();
  const height = (1552 * bay.height) / bay.width;
  c.drawImage(bay, 24, 24 + (716 - height) * 0.19, 1552, height);
  c.translate(1180, 400);
  c.rotate(0.16);
  c.shadowBlur = 35;
  c.shadowColor = "#ffdc80b0";
  c.drawImage(fox, 0, 0, 512, 512, -239, -239, 478, 478);
  c.restore();
  const word = (value, x, y, font, color, align = "left") => {
    c.fillStyle = color;
    c.textAlign = align;
    c.font = font;
    c.fillText(value, x, y);
  };
  const ink = "#103842",
    brown = "#92502b";
  word(
    "F O X F I R E    /    L A N T E R N   D I V E R S",
    52,
    797,
    "bold 20px sans-serif",
    brown,
  );
  word("Nori’s way home", 48, 878, "italic bold 67px Georgia, serif", ink);
  word(
    `${stats.gold} of 3 gold   ·   ${stats.relays} ${stats.relays === 1 ? "relay" : "relays"}`,
    52,
    945,
    "italic 32px Georgia, serif",
    brown,
  );
  rows.forEach(({ by, from, gold }, i) => {
    const x = 830 + i * 286;
    word(
      gold ? "★  GOLD" : "◇  LIT",
      x,
      812,
      "bold 21px sans-serif",
      brown,
      "center",
    );
    word(shrines[i].name, x, 871, "bold 37px Georgia, serif", ink, "center");
    word(
      from === by ? `${seat(by)} guided` : `${seat(from)} → ${seat(by)}`,
      x,
      929,
      "bold 28px sans-serif",
      ink,
      "center",
    );
  });
}
export function foxSheet(f) {
  const stops = [den, ...shrines].map((a, i) => {
    const row = document.createElement("li"),
      name = document.createElement("b"),
      state = document.createElement("span");
    name.textContent = i ? `${i} · ${a.name}` : a.name;
    row.append(name, state);
    $("fox-route").append(row);
    return { row, state, a };
  });
  const save = $("fox-save"),
    print = $("fox-print");
  let cached,
    shown = "",
    ticket = 0;
  function poster(rows) {
    const key = JSON.stringify(rows);
    if (shown === key) return;
    shown = key;
    const id = ++ticket;
    show("fox-memory", !!rows);
    if (!rows) return;
    text("fox-export", "Preparing your print…");
    save.disabled = true;
    print.hidden = true;
    const n = score(rows);
    text(
      "fox-record",
      `Last trip · ${n.gold}/3 gold · ${n.relays} ${n.relays === 1 ? "relay" : "relays"}`,
    );
    cached ??= Promise.all([load("./lantern-bay.webp"), load("./nori.webp")]);
    cached
      .then((art) => {
        if (id !== ticket) return;
        compose(print, rows, art);
        print.hidden = false;
        print.setAttribute(
          "aria-label",
          `Nori’s way home. ${$("fox-record").textContent}. ` +
            rows
              .map(
                (r, i) =>
                  `${shrines[i].name}: ${seat(r.from)} to ${seat(r.by)}`,
              )
              .join(". "),
        );
        save.disabled = false;
        text("fox-export", "");
      })
      .catch(() => {
        if (id === ticket) {
          cached = null;
          text("fox-export", "Print unavailable. Reopen the map to retry.");
        }
      });
  }
  save.onclick = () => {
    print.toBlob((blob) => {
      if (!blob) {
        text("fox-export", "Could not save. Try again.");
        return;
      }
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = "foxfire-lantern-bay.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      text("fox-export", "Print ready · 1600 × 1000");
    }, "image/png");
  };
  $("chart").addEventListener("close", () => {
    if (!cached) shown = "";
  });
  return (s, blocked) => {
    const follow = $("fox-follow");
    if ((f.done || blocked) && document.activeElement === follow)
      $("fox-tab").focus({ preventScroll: true });
    show("fox-follow", !f.done);
    follow.disabled = blocked;
    show("fox-stop", f.pinned);
    text("fox-stop", f.done ? "Back to story" : "Leave route");
    text(
      "fox-follow",
      f.pinned
        ? "Face marker & return"
        : f.step || f.leader != null
          ? "Resume escort"
          : "Follow Nori",
    );
    text("fox-name", f.done ? "The harbor answers" : f.current.name);
    text("fox-count", `FOXFIRE / ${f.step} OF 3 LIT`);
    text(
      "fox-tip",
      blocked
        ? "Finish your current request or crossing before starting Foxfire."
        : f.describe(s),
    );
    for (const [i, { a, row, state }] of stops.entries()) {
      const lit = f.rows[i - 1],
        here = a === f.current && !f.done;
      set(row, "next", here);
      const copy =
        here && f.leader == null
          ? "Call Nori"
          : lit
            ? `${lit.gold ? "★" : "✓"} ${lit.from === lit.by ? seat(lit.by) : seat(lit.from) + " → " + seat(lit.by)}`
            : !i
              ? "Found"
              : here
                ? `${seat(f.leader)} leads`
                : Math.abs(a.at[1]).toFixed(1) + " m";
      if (state.textContent !== copy) state.textContent = copy;
    }
    poster(f.last);
  };
}
