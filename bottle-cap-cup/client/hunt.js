import { TABLES, FIRST_BOSS, spawn, FLAVORS, nextLayout } from "./table.js";
import { BOSSES, shelf, complete, logWin, ready, canUse } from "./sea.js";
import { picture } from "./ocean.js";
const $ = (id) => document.getElementById(id);
const KEY = "bottle-cap-cup:sea-v1";
const count = (file) => BOSSES.filter((t) => file[t.id]).length;
const fmt = (n) => `${n} flick${n === 1 ? "" : "s"}`;
const special = ["burst", "mend"];
const description = (t) => `${t.hp} HP · ${fmt(t.shots)} · ${t.tip}`;
export function hud(s) {
  const t = TABLES[s?.layout];
  const show = !!t?.boss;
  document.body.classList.toggle("sea", show);
  $("raid-hud").hidden = !show;
  document.querySelector(".legend").hidden = show;
  if (!show) return;
  const b = s.raid || ready(t);
  $("hp-text").textContent = `${b.hp}/${t.hp} HP`;
  $("hp").max = t.hp;
  $("hp").value = b.hp;
  $("life").textContent = "♥".repeat(b.hearts) + "♡".repeat(3 - b.hearts);
  $("life").setAttribute("aria-label", `${b.hearts} of 3 lives`);
  $("fizz").textContent = `Fizz ${b.fizz}/2`;
}
export function counter(scene) {
  let saved = {},
    local = true,
    i = FIRST_BOSS,
    skill = "plain";
  function sync() {
    if (local)
      try {
        saved = shelf(localStorage.getItem(KEY));
      } catch {
        local = false;
      }
  }
  function preview(layout, foil) {
    const t = TABLES[layout],
      s = {
        layout,
        phase: "preview",
        active: 0,
        foils: [foil],
        caps: spawn(1),
        owners: [],
      };
    $("layout-name").textContent = t.name;
    $("board-mode").textContent = t.home.toUpperCase();
    hud(s);
    scene.set(s);
  }
  function welcome(foil) {
    sync();
    const n = count(saved);
    $("hunt-count").textContent = n ? `${n}/3 CARDS` : "SOLO + CO-OP";
    preview(FIRST_BOSS + 1, foil);
  }
  function choose(layout, foil) {
    i = layout;
    const t = TABLES[i];
    for (const b of $("monsters").children)
      b.setAttribute("aria-pressed", String(Number(b.value) === layout));
    $("brief").textContent = description(t);
    $("print-best").hidden = !saved[t.id];
    preview(i, foil);
  }
  function open(foil) {
    sync();
    $("monsters").replaceChildren(
      ...BOSSES.map((t, k) => {
        const b = document.createElement("button"),
          photo = document.createElement("img"),
          label = document.createElement("span"),
          note = document.createElement("small");
        photo.src = picture(t.id);
        photo.alt = "";
        photo.width = 56;
        photo.height = 56;
        label.textContent = t.name;
        note.textContent = saved[t.id]
          ? `✓ ${fmt(saved[t.id].shots)}`
          : `${t.hp} HP`;
        b.value = String(k + FIRST_BOSS);
        b.append(photo, label, note);
        b.onclick = () => choose(k + FIRST_BOSS, foil);
        return b;
      }),
    );
    $("rewards").textContent = !local
      ? "Storage unavailable. Cards last until you close this page."
      : complete(saved)
        ? "3/3 • Pearl Current is yours. Equip it under Cap finish."
        : `${count(saved)}/3 cards • Beat all three to unlock the Pearl Current cap finish.`;
    const pending = BOSSES.findIndex((b) => !saved[b.id]);
    choose(FIRST_BOSS + Math.max(0, pending), foil);
  }
  function arm(next) {
    skill = next;
    scene.skill(next);
    for (const key of special)
      $(key).setAttribute("aria-pressed", String(skill === key));
    if (!$("powers").hidden)
      $("launch").textContent =
        next === "burst"
          ? "Fire Burst"
          : next === "mend"
            ? "Mend & flick"
            : "Flick cap";
  }
  for (const name of special)
    $(name).onclick = () => arm(skill === name ? "plain" : name);
  function power(s, blocked) {
    $("powers").hidden = !s?.raid;
    for (const name of special)
      $(name).disabled = blocked || !s?.raid || !canUse(s.raid, name);
  }
  function announce(s) {
    const t = TABLES[s.layout],
      b = s.raid,
      mine = s.you === s.active,
      rolling = s.phase === "rolling";
    const side = s.mode === "party" ? `Crew · P${s.active + 1}` : "Solo";
    const n = b.shots + 1;
    $("board-mode").textContent =
      `${rolling ? "FIRING" : mine ? "YOUR FLICK" : "THEIR FLICK"} · P${s.active + 1} · ${n}/${t.shots}`;
    $("eyebrow").textContent =
      `${side.toUpperCase()} / ${t.home.toUpperCase()}`;
    $("turn-title").textContent = rolling
      ? "Caps away!"
      : mine
        ? "Your shot."
        : `${FLAVORS[s.active].name}’s turn.`;
    const last = b.last;
    const log = last
      ? last.skill === "timeout"
        ? "Time up! −1 life."
        : last.damage
          ? `${last.skill === "mend" ? "+1 life · " : ""}${last.bank ? "Bank" : last.skill === "burst" ? "Burst" : "Hit"}! −${last.damage} HP.`
          : last.skill === "mend"
            ? "Mend saved a life."
            : "Miss! −1 life."
      : "Three misses sink the boat.";
    const call = rolling
      ? "Watch the splash."
      : mine
        ? "Tap the boss to aim, then flick."
        : `P${s.you + 1}: tap the board once to mark a spot for your teammate. Or press B on the board to mark the boss.`;
    $("instruction").textContent = log + " " + call;
    $("tip").textContent =
      b.fizz === 2
        ? "Fizz full! Burst passes through black pearls and adds damage. Mend restores one life. Pick one before flicking, or save the charge."
        : `${t.armor ? "Scale armor: 1 direct" : "2 direct"} · 4 after a bounce. Two regular shots fill Fizz. ` +
          (b.shots === 0 ? t.tip : "");
  }
  let previous = "";
  function result(s) {
    const t = TABLES[s.layout],
      b = s.raid,
      win = b.hp === 0,
      crew = s.mode === "party";
    if (win && previous !== s.turn) {
      previous = s.turn;
      sync();
      if (logWin(saved, s))
        try {
          localStorage.setItem(KEY, JSON.stringify(saved));
        } catch {
          local = false;
        }
    }
    $("catch").src = picture(t.id);
    $("catch").hidden = false;
    $("receipt").textContent =
      `${t.home.toUpperCase()} / ${crew ? "CREW" : "SOLO"}`;
    $("verdict").textContent = win
      ? crew
        ? "Crew victory!"
        : "Bounty claimed!"
      : b.hearts
        ? "Out of caps!"
        : "Overboard!";
    $("summary").textContent =
      `${t.name} · ${fmt(b.shots)} · ${b.banks} bank hit${b.banks === 1 ? "" : "s"}. ` +
      (win
        ? `${b.hearts} of 3 lives left.`
        : `${b.hp} HP left. Try a bank shot or save Fizz for Burst.`);
    $("best").textContent =
      `${count(saved)}/3 cards. ` +
      (win
        ? complete(saved)
          ? "Pearl Current unlocked!"
          : `Best here: ${fmt(saved[t.id].shots)}.`
        : "Win to collect the boss card.") +
      (crew ? ` ${s.readyCount}/${s.players} crew ready.` : "") +
      (local ? "" : " Storage unavailable.");
    $("board-mode").textContent = win ? "FINAL · VICTORY" : "FINAL · RETRY";
    $("again").textContent = s.ready
      ? "Waiting for crew…"
      : (crew ? "Ready · " : "") +
        (win ? `Next: ${TABLES[nextLayout(s.layout)].name}` : "Retry");
    $("again").disabled = s.ready;
    $("retry").hidden = crew || !win;
    $("port").hidden = crew;
    $("trophy").hidden = !win;
    $("trophy").onclick = () => download(t, { ...b, crew: s.players });
  }
  $("print-best").onclick = () => download(TABLES[i], saved[TABLES[i].id]);
  sync();
  return {
    get layout() {
      return i;
    },
    get skill() {
      return skill;
    },
    unlocked() {
      sync();
      return complete(saved);
    },
    open,
    welcome,
    power,
    arm,
    announce,
    result,
  };
}

async function download(t, r) {
  try {
    const load = async (name) => {
      const img = new Image();
      img.src = picture(name);
      await img.decode();
      return img;
    };
    const [sea, monster] = await Promise.all([load("sea"), load(t.id)]);
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = 1200;
    const g = c.getContext("2d"),
      ink = "#0c3240",
      cream = "#fff0cb";
    g.fillStyle = cream;
    g.fillRect(0, 0, c.width, c.height);
    function print(line, y, sz, color = ink, font = "monospace") {
      g.textAlign = "center";
      g.font = `bold ${sz}px ${font}`;
      g.fillStyle = color;
      g.fillText(line, 450, y, 800);
    }
    print(
      `BOTTLE CAP CUP   /   SODA SEA   /   0${BOSSES.indexOf(t) + 1}`,
      78,
      32,
    );
    g.drawImage(sea, 0, 112, 900, 728);
    g.drawImage(monster, 144, 156, 612, 612);
    print(t.name, 951, 95, t.color, "Georgia");
    print(
      `${t.home.toUpperCase()}   /   ${r.crew === 1 ? "SOLO" : r.crew + "-CAP CREW"}`,
      1017,
      35,
    );
    g.strokeStyle = ink;
    g.lineWidth = 3;
    g.setLineDash([12, 8]);
    g.beginPath();
    g.moveTo(44, 1060);
    g.lineTo(856, 1060);
    g.stroke();
    print(
      `${r.shots} FLICKS    ·    ${r.banks} BANKS    ·    ${r.hearts}/3 LIVES`,
      1140,
      32,
    );
    const blob = await new Promise((res) => c.toBlob(res));
    const a = document.createElement("a"),
      url = URL.createObjectURL(blob);
    a.href = url;
    a.download = `Soda-Sea-${t.id}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  } catch {
    $("notice").textContent = "The card did not print. Please try again.";
  }
}
