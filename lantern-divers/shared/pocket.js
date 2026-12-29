// A reef is a souvenir. Nothing in this module sends room inputs or edits a journal.
import { tripLog } from "./pilot.js";
export const key = "lantern-divers/pocket-v1";
// Array indices are also atlas cells and permanent visit IDs. Append, never reorder.
export const residents = [
  {
    name: "Marigold",
    hint: "A veiltail who loves the morning tide.",
    when: () => true,
  },
  {
    name: "Peach",
    hint: "A pocket octopus with eight good hugs.",
    when: () => true,
  },
  {
    name: "Honeydrop",
    hint: "Take a rated puffer portrait in Afterglow.",
    trip: "afterglow",
    when: (g) => g.film.shots.has("puffer"),
  },
  {
    name: "Lullaby",
    hint: "Finish a Whalesong concert.",
    trip: "whalesong",
    when: (g) => g.song.wins > 0,
  },
  {
    name: "Starlace",
    hint: "Free a pup in Ghost Nets or chart a ray.",
    trip: "ghost-nets",
    when: (g) => g.nets.freed.size > 0 || g.found.has("ray"),
  },
  {
    name: "Chime",
    hint: "Chart wildlife with a nearby pulse. Try west of the bell.",
    trip: "solo",
    when: (g) => g.found.size > 0,
  },
  {
    name: "Comet",
    hint: "Grow a garden in Bloomtide or photograph Comet.",
    trip: "bloomtide",
    when: (g) => g.bloom.opened.size > 0 || g.film.shots.has("horse"),
  },
  {
    name: "Mossback",
    hint: "Return the ferry bell or chart a turtle.",
    trip: "solo",
    when: (g, s) => s.bell || g.found.has("turtle"),
  },
  {
    name: "Moon moth",
    hint: "Cross all three Twin Lights arches.",
    trip: "twin-launch",
    when: (g) => g.twins.total > 0,
  },
  {
    name: "Midnight",
    hint: "Win a tide in Starfall.",
    trip: "starfall",
    when: (g) => g.sky.completed > 0,
  },
  {
    name: "Crown",
    hint: "Welcome the Night Ferry or photograph Crown.",
    trip: "solo",
    when: (g) => g.ferry.arrived || g.film.shots.has("dragon"),
  },
  {
    name: "Miso",
    hint: "Finish all three supper orders. Peeking is fine!",
    when: (_, s) => s.wins > 0,
  },
  {
    name: "Nori",
    hint: "Guide the tidefox through all three Foxfire shrines.",
    trip: "foxfire",
    when: (g) => g.fox.total > 0,
  },
];
export const decorNames = ["Fan coral", "Pearl", "Wreck", "Lantern"],
  lights = ["Daylight", "Moonrise", "Aurora"];
const integer = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const pet = (id) => integer(id, 0, residents.length - 1);
const point = (p) =>
  p === null ||
  (Array.isArray(p) &&
    p.length === 2 &&
    integer(p[0], 10, 90) &&
    integer(p[1], 72, 94));
const fresh = () => ({
  fish: [0, 1],
  light: 0,
  decor: [[20, 88], null, null, [77, 87]],
  guest: null,
});
export const shorePoint = (x, y) => [
  Math.max(10, Math.min(90, Math.round(x))),
  Math.max(72, Math.min(94, Math.round(y))),
];
// Only the drawing travels. Never include free text, location.search, names,
// an album image, account data, or unlock flags in a visit.
export function stamp(v) {
  if (
    !v ||
    !Array.isArray(v.fish) ||
    !integer(v.fish.length, 1, 6) ||
    !Array.from(v.fish).every(pet) ||
    new Set(v.fish).size !== v.fish.length ||
    !integer(v.light, 0, 2) ||
    !Array.isArray(v.decor) ||
    v.decor.length !== 4 ||
    !Array.from(v.decor).every(point) ||
    !(v.guest === null || pet(v.guest))
  )
    return null;
  const rune = (i) => i.toString(13);
  return [
    "#reef=1",
    v.light,
    v.fish.map(rune).join(""),
    v.guest === null ? "-" : rune(v.guest),
    ...v.decor.map((p) => (p ? p.join("") : "-")),
  ].join(".");
}
export function visit(code) {
  if (
    typeof code !== "string" ||
    code.length > 64 ||
    !/^#reef=1\.[0-2]\.[0-9abc]{1,6}\.[0-9abc-](?:\.(?:-|\d{4})){4}$/.test(code)
  )
    return null;
  const [, light, fish, guest, ...props] = code.split("."),
    id = (x) => parseInt(x, 13);
  const v = {
    fish: Array.from(fish, id),
    light: Number(light),
    guest: guest === "-" ? null : id(guest),
    decor: props.map((s) =>
      s === "-" ? null : [Number(s.slice(0, 2)), Number(s.slice(2))],
    ),
  };
  return stamp(v) === code ? v : null;
}
export function guestOf(v, id, owned) {
  if (!owned.includes(id) || !pet(id)) return null;
  const copy = visit(stamp(v));
  if (copy) copy.guest = id;
  return copy;
}
export function pocket(db, guide) {
  const log = tripLog(db);
  let last,
    temporary = false,
    state = { bell: false, wins: 0, best: 0 },
    view = fresh(),
    kept = null,
    undo = null;
  const owned = () =>
    residents.flatMap((r, i) => (r.when(guide, state) ? [i] : []));
  function normalize() {
    const ids = owned();
    view.fish = view.fish.filter((i) => ids.includes(i));
    if (!view.fish.length) view.fish = [0, 1];
    if (view.light === 2 && state.best < 3) view.light = 0;
  }
  function refresh() {
    let raw;
    try {
      raw = db.getItem(key);
    } catch {
      temporary = true;
      return;
    }
    if (raw !== last) {
      last = raw;
      let data;
      try {
        data =
          typeof raw === "string" && raw.length <= 512 ? JSON.parse(raw) : null;
      } catch {
        data = null;
      }
      const wins = integer(data?.wins, 1, Number.MAX_SAFE_INTEGER)
        ? data.wins
        : 0;
      state = {
        bell: data?.bell === true,
        wins,
        best: wins && integer(data.best, 0, 3) ? data.best : 0,
      };
      const home = visit(data?.home);
      view = home && home.guest === null ? home : fresh();
      kept = visit(data?.kept);
      undo = null;
    }
    // Earlier releases kept a validated shore caption. It counts only here,
    // never as proof of a quest, a purchase or a claim on the room.
    state.bell ||= Boolean(log.shore());
    normalize();
  }
  function save() {
    const raw = JSON.stringify({
      ...state,
      home: stamp(view),
      kept: stamp(kept),
    });
    try {
      db.setItem(key, raw);
      last = raw;
      temporary = false;
    } catch {
      temporary = true;
    }
    return true;
  }
  refresh();
  return {
    refresh,
    get view() {
      return view;
    },
    get kept() {
      return kept;
    },
    get owned() {
      return owned();
    },
    get temporary() {
      return temporary;
    },
    get best() {
      return state.best;
    },
    get wins() {
      return state.wins;
    },
    get canUndo() {
      return !!undo;
    },
    observe(s) {
      if (
        !state.bell &&
        s?.phase === "dive" &&
        s.profile.completed.includes("tideglass/bell")
      ) {
        refresh();
        state.bell = true;
        save();
      }
    },
    toggle(id) {
      refresh();
      if (!owned().includes(id)) return false;
      const list = view.fish,
        idx = list.indexOf(id);
      if (idx === -1) {
        if (list.length >= 6) return false;
        list.push(id);
      } else {
        if (list.length === 1) return false;
        list.splice(idx, 1);
      }
      return save();
    },
    place(i, x, y) {
      if (
        !integer(i, 0, 3) ||
        (x !== null && (!Number.isFinite(x) || !Number.isFinite(y)))
      )
        return false;
      refresh();
      const next = x === null ? null : shorePoint(x, y);
      if (String(view.decor[i]) === String(next)) return false;
      undo = { i, old: view.decor[i] };
      view.decor[i] = next;
      return save();
    },
    undo() {
      refresh();
      if (!undo) return false;
      view.decor[undo.i] = undo.old;
      undo = null;
      return save();
    },
    light(n) {
      refresh();
      if (!integer(n, 0, 2) || (n === 2 && state.best < 3)) return false;
      view.light = n;
      return save();
    },
    pin(v) {
      refresh();
      if (v !== null && !stamp(v)) return false;
      kept = visit(stamp(v));
      return save();
    },
    award(stars) {
      if (!integer(stars, 0, 3)) return false;
      refresh();
      state.wins = Math.min(Number.MAX_SAFE_INTEGER, state.wins + 1);
      state.best = Math.max(state.best, stars);
      return save();
    },
  };
}
export const menu = ["Kelp", "Berry", "Star"];
export function roll(length, random = Math.random) {
  const result = [];
  for (let i = 0; i < length; i++) {
    const choices = menu.map((_, n) => n).filter((n) => n !== result.at(-1));
    result.push(choices[Math.floor(random() * choices.length)]);
  }
  return result;
}
// A course starts in study mode. No real-time deadline or playback timer.
export function supper(reef, random = Math.random) {
  let phase = "idle",
    round = 0,
    pos = 0,
    stars = 0,
    perfect = false,
    order = [];
  function course() {
    phase = "study";
    pos = 0;
    perfect = true;
    order = roll(++round + 1, random);
  }
  return {
    get phase() {
      return phase;
    },
    get round() {
      return round;
    },
    get stars() {
      return stars;
    },
    get order() {
      return order;
    },
    get pos() {
      return pos;
    },
    get perfect() {
      return perfect;
    },
    start() {
      stars = round = 0;
      course();
    },
    ready() {
      if (phase === "study") phase = "serve";
    },
    peek() {
      if (phase === "serve") {
        phase = "study";
        perfect = false;
      }
    },
    serve(food) {
      if (phase !== "serve" || !integer(food, 0, menu.length - 1)) return false;
      if (order[pos] !== food) {
        perfect = false;
        pos = 0;
        phase = "study";
        return "miss";
      }
      if (++pos < order.length) return "bite";
      if (perfect) stars++;
      if (round < 3) {
        course();
        return "next";
      }
      phase = "done";
      reef.award(stars);
      return "finish";
    },
  };
}
