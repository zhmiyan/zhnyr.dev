import {
  CLASSIC,
  STOPS,
  TABLES,
  FOILS,
  restore,
  stamps,
  punch,
} from "./table.js";
const $ = (id) => document.getElementById(id),
  KEY = "bottle-cap-cup:express-v1";
const indexOfStop = (i) => i - CLASSIC.length;
export const stopNumber = (i) => String(indexOfStop(i) + 1).padStart(2, "0");
export const gameName = (i) =>
  TABLES[i].boss ? "Co-op Hunt" : TABLES[i].stars ? "Star Scramble" : "Classic";
export const runTip = [
  "Pull down to shoot up. The dotted line ends at your landing spot. An × marks a collision instead.",
  "Tap the star on the bend, then set the power until the ghost cap rests on it.",
  "Those coral POP bumpers send you flying. Try a bank shot, or weave around them.",
  "The two low stars line up. Save a flick by sweeping across both in one go.",
  "Angle past the coffee cup. You can collect the three stars in any order.",
  "The last train is waiting. Plan where you’ll stop, not just which stars you’ll touch.",
];
export function timetable(preview, unlocked) {
  let card = restore(),
    selected = CLASSIC.length,
    canSave = true;
  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw && canSave) card = restore(raw, unlocked());
    } catch {
      canSave = false;
    }
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(card));
    } catch {
      canSave = false;
    }
  }
  function refresh() {
    read();
    const count = stamps(card),
      pearl = unlocked();
    $("stamp-count").textContent = `${count} / ${STOPS.length}`;
    $("foils").replaceChildren(
      ...FOILS.map(({ needs, name, mark, sea }, i) => {
        const locked = sea ? !pearl : count < needs;
        const option = new Option(
          `${mark || ""} ${name}${locked ? (sea ? " · Boss Hunt" : " · " + needs + " stamps") : ""}`,
          String(i),
        );
        option.disabled = locked;
        return option;
      }),
    );
    $("foils").value = String(card.foil);
    const next = FOILS.find((f) => f.needs > count);
    $("award").textContent = !canSave
      ? "Storage unavailable. Stamps last until you close this page."
      : next
        ? `${count}/${STOPS.length} stamped · ${next.name} finish at ${next.needs} ${next.needs === 1 ? "stamp" : "stamps"}.`
        : "Every stop stamped. All three rail finishes unlocked!";
    const first = STOPS.findIndex((t) => !card.best[t.id]);
    selected = CLASSIC.length + Math.max(0, first);
  }
  function choose(i) {
    selected = i;
    for (const b of $("stops").children)
      b.setAttribute("aria-pressed", String(Number(b.value) === selected));
    $("depart").textContent = `Play stop ${stopNumber(i)} ↗`;
    preview(i, card.foil);
  }
  function list() {
    $("stops").replaceChildren(
      ...STOPS.map((stop, k) => {
        const i = k + CLASSIC.length;
        const b = document.createElement("button"),
          num = document.createElement("b"),
          name = document.createElement("span"),
          record = document.createElement("small");
        b.type = "button";
        b.value = String(i);
        num.textContent = stopNumber(i);
        name.textContent = stop.name;
        const best = card.best[stop.id];
        record.textContent = best ? `★ ${best.score} pt · ${best.shots}×` : "—";
        record.setAttribute(
          "aria-label",
          best ? `${best.score} points in ${best.shots} flicks` : "Not stamped",
        );
        b.append(num, name, record);
        b.onclick = () => choose(i);
        return b;
      }),
    );
    choose(selected);
  }
  function receipt(s) {
    read();
    const reward = punch(card, s);
    save();
    const best = card.best[TABLES[s.layout].id];
    const line = reward
      ? `${reward.mark} ${reward.name} unlocked! Equip it under Cap finish.`
      : best
        ? `Best: ${best.score} pts in ${best.shots} flick${best.shots === 1 ? "" : "s"}.`
        : "Finish this stop to earn its stamp.";
    return (
      `${stamps(card)}/${STOPS.length} stamps · ${line}` +
      (!canSave ? " Page only: storage unavailable." : "")
    );
  }
  $("foils").onchange = () => {
    const chosen = Number($("foils").value);
    read();
    if (
      FOILS[chosen]?.sea ? unlocked() : FOILS[chosen]?.needs <= stamps(card)
    ) {
      card.foil = chosen;
      save();
      preview(selected, chosen);
    }
  };
  for (const [i, t] of TABLES.entries())
    $("route").add(new Option(`${gameName(i)} · ${t.name}`, String(i)));
  return {
    get foil() {
      return card.foil;
    },
    get layout() {
      return selected;
    },
    list,
    refresh,
    receipt,
  };
}

// Compose a pocket-size souvenir from the actual artwork and settled receipt.
export async function ticket(s) {
  const art = $("stamp-art");
  await art.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 990;
  const g = canvas.getContext("2d");
  const cream = "#fff1ce",
    navy = "#0b2a3b",
    red = "#aa392b";
  g.fillStyle = cream;
  g.fillRect(0, 0, 1080, 990);
  function print(value, x, y, size, color, font = "monospace", align = "left") {
    g.font = `bold ${size}px ${font}`;
    g.textAlign = align;
    g.fillStyle = color;
    g.fillText(value, x, y);
  }
  print("BOTTLE CAP CUP   /   STAR SODA EXPRESS", 48, 75, 34, navy);
  print("NO. " + stopNumber(s.layout), 1032, 75, 34, red, "monospace", "right");
  g.drawImage(art, 0, 114, 1080, 540);
  print(TABLES[s.layout].name, 48, 755, 78, navy, "Georgia");
  print("★  ★  ★     ALL STARS ABOARD", 52, 818, 31, red);
  g.strokeStyle = navy;
  g.setLineDash([12, 10]);
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 862);
  g.lineTo(1078, 862);
  g.stroke();
  const n = s.used[0];
  print(
    `${n} FLICK${n === 1 ? "" : "S"}   /   ${s.scores[0]} POINTS`,
    48,
    937,
    37,
    navy,
  );
  print(
    s.scores[0] === 5 ? "BULLSEYE" : "DELIVERED",
    1032,
    937,
    40,
    red,
    "Georgia",
    "right",
  );
  const blob = await new Promise((resolve) => canvas.toBlob(resolve));
  if (!blob) throw Error("ticket");
  const url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = `Star-Soda-${TABLES[s.layout].id}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
