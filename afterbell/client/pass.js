import { clubBook, showInvite } from "./club.js";
import { mountPost } from "./postbag.js";
import { recaps } from "./recap.js";
import { workshopBook } from "./workshop.js";
import { mountPlanner } from "./pins.js";
import { collection } from "./board.js";
import { tickets } from "./tickets.js";
import { portrait } from "./passenger.js";
import { challenges, earned } from "../game/stamps.js";
import { species } from "../game/bestiary.js";
import { lines, stationFor } from "../game/station.js";

// Solo bests retain all three original keys. A crew stamp never changes a solo record.
export function records(storage) {
  const cache = new Map(),
    album = tickets(storage),
    log = recaps(storage);
  const keys = (id, crew) => [
    crew
      ? `afterbell:crew:best:${id}`
      : `afterbell:best${id === "mothline" ? "" : ":" + id}`,
    `afterbell:${crew ? "crew:" : ""}pass:${id}`,
    `afterbell:${crew ? "crew:" : ""}score:${id}`,
  ];
  function read(id, crew = false) {
    const [time, key, points] = keys(id, crew),
      level = stationFor(id);
    let { best, stamps, score } = cache.get(key) ?? {
      best: 0,
      stamps: [],
      score: 0,
    };
    try {
      const db = storage ?? localStorage;
      const saved = Number(db.getItem(time));
      if (Number.isFinite(saved) && saved > 0)
        best = Math.min(best || saved, saved);
      const saved_score = Number(db.getItem(points));
      if (Number.isFinite(saved_score)) score = Math.max(score, saved_score);
      const marks = JSON.parse(db.getItem(key));
      if (Array.isArray(marks)) stamps = stamps.concat(marks);
    } catch {}
    if (best > 0)
      stamps = stamps.concat(
        best <= level.par ? ["board", "express"] : ["board"],
      );
    return {
      best,
      score,
      stamps: Object.keys(challenges(level)).filter((k) => stamps.includes(k)),
    };
  }
  const club = clubBook(storage, read),
    workshop = workshopBook(storage);
  function save(s) {
    const crew = !!s.you,
      old = read(s.line, crew);
    if (s.phase !== "won") return old;
    workshop.save(s);
    club.record(s);
    album.stamp(s);
    log.board(s);
    const [time, key, points] = keys(s.line, crew);
    const best =
        s.trip || s.run ? old.best : Math.min(old.best || s.clock, s.clock),
      score = s.trip || s.run ? old.score : Math.max(old.score, s.score),
      stamps = [...new Set([...old.stamps, ...earned(s)])];
    cache.set(key, { best, stamps, score });
    try {
      const db = storage ?? localStorage;
      if (!s.trip && !s.run) db.setItem(time, String(best));
      db.setItem(key, JSON.stringify(stamps));
      if (!s.trip && !s.run) db.setItem(points, String(score));
    } catch {}
    return { best, score, stamps };
  }
  return {
    read,
    save,
    workshop: workshop.read,
    badge: club.badge,
    invited: club.invited,
    trail: club.trail,
    unlocked: club.unlocked,
    ticket: album.ticket,
    canPaint: album.canPaint,
    overtime: album.overtime,
    paint: album.paint,
    splits: log.splits,
    lastTrip: log.lastTrip,
  };
}

export function mountPass(book, pins, select, express) {
  const $ = (id) => document.getElementById(id);
  const dialog = $("pass");
  let crew = false;
  function row(tag, parent, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  let selected;
  function pick(id, job = "") {
    dialog.close();
    select(id, job);
  }
  function carriage() {
    const windows = $("car-windows");
    windows.replaceChildren();
    const riders = Object.values(lines).filter((line) => line.stray);
    const known = new Set(
      riders.filter((l) => book.read(l.id, crew).stamps.includes("rescue")),
    );
    function reveal(line) {
      selected = line.id;
      showInvite($, book, selected, crew, pick);
      for (const b of windows.children)
        b.setAttribute("aria-pressed", String(b.dataset.route === selected));
      const cat = line.stray;
      $("car-story").textContent = known.has(line)
        ? cat.story
        : `${cat.name} waits at ${line.name}. Bring a note to the pink circle. Ring a bell before the escort takes a hit, then board.`;
      $("car-go").textContent = `Pick ${line.name}`;
      $("car-go").onclick = () => pick(line.id);
    }
    for (const line of riders) {
      const cat = line.stray,
        done = known.has(line);
      const b = row("button", windows, "");
      b.dataset.route = line.id;
      b.setAttribute(
        "aria-label",
        cat.name + (done ? " aboard" : " waiting") + " · " + line.name,
      );
      b.classList.toggle("aboard", done);
      if (book.badge(line.id, crew)) b.dataset.club = "done";
      else if (book.invited(line.id)) b.dataset.club = "ready";
      const img = document.createElement("img");
      img.src = portrait(cat);
      img.alt = "";
      img.width = 60;
      img.height = 60;
      b.append(img);
      row("span", b, cat.name);
      b.onclick = () => reveal(line);
    }

    $("car-label").textContent =
      `Cat Car · ${known.size}/${riders.length} aboard`;
    if (riders.length)
      reveal(
        riders.find((l) => l.id === selected) ??
          riders.find((l) => known.has(l) && !book.badge(l.id, crew)) ??
          riders.find((l) => known.has(l)) ??
          riders.find((l) => book.invited(l.id) || book.unlocked(l.id)) ??
          riders[0],
      );
  }
  const drawPost = mountPost(book, pick);
  function draw() {
    carriage();
    plans.seals(book);
    drawPost(crew);
    collection(book, crew, (id) => {
      dialog.close();
      express(id);
    });
    const list = $("pass-stations");
    list.replaceChildren();
    let completed = 0,
      total = 0;
    for (const line of Object.values(lines)) {
      const { best, score, stamps } = book.read(line.id, crew);
      const button = row("button", list, "");
      button.dataset.line = line.id;
      row("strong", button, line.name);
      row(
        "small",
        button,
        best
          ? `${best.toFixed(1)}s · ${score.toLocaleString("en-US")} pts`
          : stamps.includes("board")
            ? "Express · aboard"
            : "No trip yet",
      );
      const marks = row("span", button, "");
      for (const [id, text] of Object.entries(challenges(line))) {
        const done = stamps.includes(id);
        const mark = row("span", marks, (done ? "✓ " : "○ ") + text);
        mark.classList.toggle("stamped", done);
        if (done) completed++;
        total++;
      }
      button.onclick = () => pick(line.id);
    }
    $("pass-mode").textContent = crew ? "Show solo" : "Show crew";
    $("pass-count").textContent =
      `${crew ? "Crew" : "Solo"} · ${completed}/${total} stamps`;
  }
  for (const moth of Object.values(species)) {
    row("dt", $("moth-guide"), moth.name);
    row("dd", $("moth-guide"), moth.tip);
  }
  const plans = mountPlanner($, pins);
  const pages = {
    "cat-car": "Cats",
    postbag: "Post",
    planner: "Kit",
    garage: "Tickets",
    ledger: "Stamps",
    bestiary: "Moths",
  };
  function chapter(active) {
    const planning = active === "planner";
    for (const id of Object.keys(pages)) {
      $(id).hidden = id !== active;
      $("page-" + id).setAttribute("aria-pressed", String(id === active));
    }
    $("pin-count").hidden = $("unpin").hidden = !planning;
    $("pass-mode").hidden = $("pass-count").hidden =
      planning || active === "bestiary";
    $("pass-count").parentElement.hidden = active === "bestiary";
    dialog.scrollTop = 0;
  }
  for (const [id, label] of Object.entries(pages)) {
    const b = row("button", $("chapters"), label);
    b.id = "page-" + id;
    b.setAttribute("aria-controls", id);
    b.onclick = () => chapter(id);
  }
  function openAt(id) {
    crew = false;
    // Keep the worn trail in reach, even if the same ride unlocked a new kitten.
    selected = book.trail() || undefined;
    draw();
    chapter(id);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  $("plan-open").onclick = () => openAt("planner");
  $("pass-open").onclick = () => openAt("cat-car");
  $("pass-mode").onclick = () => {
    crew = !crew;
    draw();
  };
  $("pass-close").onclick = () => dialog.close();
}
