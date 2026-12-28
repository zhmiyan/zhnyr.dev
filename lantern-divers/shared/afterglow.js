import { dist, lineOpen } from "./world.js";

// Radii include the lantern pose. The same centres guide the compass, animation
// and photographer; none of these cosmetic rewards modify a server journal.
export const subjects = [
  {
    id: "puffer",
    name: "Honeydrop puffer",
    at: [1.9, -3.5, -1.4],
    radius: 0.84,
    color: "#ffbc54",
    hint: "Just beyond the pier · 4 m",
    note: "The pier kids count its freckles to tell the time. It always says five past supper.",
  },
  {
    id: "cuttle",
    name: "Silkfin cuttle",
    at: [10, -7.6, -7.6],
    radius: 1,
    color: "#ff7996",
    hint: "East of the keel · 8 m",
    note: "Two ripples mean hello. Three mean it’s already seen its reflection in your lens.",
  },
  {
    id: "horse",
    name: "Comet seahorse",
    at: [1, -15.5, -18.4],
    radius: 1.07,
    color: "#66ffe3",
    hint: "Beyond the stern · 16 m",
    note: "Every winter a string of these little comets retraces the old ferry route.",
  },
  {
    id: "dragon",
    name: "Crown sea dragon",
    at: [-11.5, -7.8, -0.5],
    radius: 1.32,
    color: "#d9acff",
    hint: "The western garden · 8 m",
    note: "That crown is a nursery. Each little light will swim away on the first tide of spring.",
  },
];
export const rare = subjects.at(-1);
export function illuminated(d, s, unlocked) {
  const b = s?.beacon;
  if (!b || b.until <= s.now) return null;
  let best = 6,
    lit = null;
  for (const a of subjects) {
    if (a === rare && !unlocked) continue;
    const gap = dist(a.at, b.at);
    if (gap <= best && lineOpen(d, b.at, a.at)) {
      lit = a.id;
      best = gap;
    }
  }
  return lit;
}
const small = 0.25,
  large = 0.77;
// projection is the real camera's normalized device coordinate, including
// zoom. fill is the diameter relative to the shorter edge of the photo.
export function grade(d, a, from, { x, y, z }, fill, litId) {
  const off = Math.max(Math.abs(x), Math.abs(y)),
    gap = dist(from, a.at);
  if (
    !(
      z >= -1 &&
      z <= 1 &&
      off <= 0.78 &&
      fill >= 0.13 &&
      fill <= 1.04 &&
      gap >= 1.6 &&
      gap <= 7
    ) ||
    !lineOpen(d, from, a.at)
  )
    return 0;
  if (off > 0.31 || fill < small || fill > large) return 1;
  return litId === a.id ? 3 : 2;
}
// The live meter uses the same short-edge scale and thresholds as the actual
// exposure. Round toward the safe side: the displayed endpoints must work.
export function composition(d, a, from, projection, scale, litId) {
  const gap = dist(from, a.at),
    span = a.radius * scale,
    fill = span / Math.max(0.01, gap);
  const near = Math.ceil(10 * Math.max(1.6, span / large)) / 10,
    far = Math.floor(10 * Math.min(6, span / small)) / 10;
  const stars = grade(d, a, from, projection, fill, litId);
  const adjust =
    stars >= 2
      ? stars === 3
        ? "snap"
        : gap > 6
          ? "closer"
          : "pulse"
      : !lineOpen(d, from, a.at)
        ? "blocked"
        : gap < 1.6
          ? "back"
          : gap > 7
            ? "closer"
            : !(projection.z >= -1 && projection.z <= 1) ||
                Math.max(Math.abs(projection.x), Math.abs(projection.y)) > 0.31
              ? "aim"
              : fill > large
                ? "wide"
                : "closer";
  return { gap, stars, near, far, adjust };
}
// Limit only a direct forward approach to the pinned animal. A partial stick
// stroke remains precise. Turning away, strafing or backing up stays free.
export function precisionStroke(d, subject, from, u) {
  if (!subject || u.f <= 0 || Math.abs(u.s) > 0.07) return u;
  const at = subject.at,
    gap = dist(from, at);
  if (gap > 6.8 || gap < 1.6) return u;
  const rate = Math.hypot(u.f, u.v),
    limit = 0.19 + Math.max(0, gap - 4.85) * 0.42;
  if (rate <= limit) return u;
  const ahead =
    -(at[0] - from[0]) * Math.sin(u.yaw) - (at[2] - from[2]) * Math.cos(u.yaw);
  if (
    ahead * u.f + (at[1] - from[1]) * u.v < 0.94 * rate * gap ||
    !lineOpen(d, from, at)
  )
    return u;
  return { ...u, f: (u.f * limit) / rate, v: (u.v * limit) / rate };
}
// One key per plate: a snapshot from an older tab can't replace the book.
// Up to four compressed portraits and one rolling postcard, never raw pixels.
const prefix = "lantern-divers/afterglow-v1/";
const slots = [...subjects, { id: "postcard", name: "Tideglass Harbor" }];
export const maxImage = 320000;
function valid(plate, a) {
  return (
    plate?.id === a.id &&
    (a.id === "postcard"
      ? plate.stars === 0
      : [1, 2, 3].includes(plate.stars)) &&
    Number.isFinite(plate.depth) &&
    plate.depth >= 0 &&
    plate.depth <= 22 &&
    typeof plate.image === "string" &&
    plate.image.length <= maxImage &&
    /^data:image\/jpeg;base64,\/9j\/[a-z0-9+/]+=*$/i.test(plate.image)
  );
}
export function darkroom(store) {
  const shots = new Map(),
    unsaved = new Map();
  const rareUnlocked = () =>
    subjects.every((a) => a === rare || shots.has(a.id));
  const complete = () => rareUnlocked() && shots.has(rare.id);
  let enabled = true;
  function save(id, text) {
    try {
      store.setItem(prefix + id, text);
      unsaved.delete(id);
    } catch {
      // Remember which print was on disk before the first failed edit.
      if (!unsaved.has(id)) unsaved.set(id, shots.get(id)?.image);
    }
  }
  function print(a, plate) {
    return {
      id: a.id,
      name: a.name,
      depth: plate.depth,
      lit: !!plate.lit,
      crew: !!plate.crew,
      stars: a.id === "postcard" ? 0 : plate.stars,
      image: plate.image,
    };
  }
  function put(shot) {
    save(shot.id, JSON.stringify(shot));
    shots.set(shot.id, shot);
  }
  // The album receives the live Map, not the whole darkroom. Keep its edit
  // alongside the photos so it uses the same storage and quota fallback.
  Object.defineProperty(shots, "protect", {
    value(id, enabled) {
      const a = subjects.find((item) => item.id === id),
        seen = shots.get(id);
      if (!a || !seen || typeof enabled !== "boolean") return null;
      // An open album may predate a retake in another tab.
      restore(a);
      const shot = shots.get(id);
      if (!shot || shot.image !== seen.image || shot.stars !== seen.stars)
        return null;
      const next = { ...shot };
      if (enabled) next.protected = true;
      else delete next.protected;
      put(next);
      return { temporary: unsaved.size > 0 };
    },
  });
  function restore(a) {
    const pending = unsaved.has(a.id) && shots.get(a.id);
    let shot;
    try {
      shot = JSON.parse(store.getItem(prefix + a.id) || "null");
    } catch (e) {
      // Discard broken JSON, but keep our copy if access was denied.
      if (!(e instanceof SyntaxError)) return;
    }
    if (!valid(shot, a)) {
      if (!pending) shots.delete(a.id);
      return;
    }
    // Don't undo a local edit on refresh, or overwrite another tab's retake.
    if (
      pending &&
      (pending.stars > shot.stars ||
        (pending.stars === shot.stars && unsaved.get(a.id) === shot.image))
    )
      return;
    unsaved.delete(a.id);
    const photo = print(a, shot);
    if (photo.stars && shot.protected === true) photo.protected = true;
    shots.set(a.id, photo);
  }
  function refresh() {
    for (const a of slots) restore(a);
    if (!rareUnlocked()) shots.delete(rare.id);
    if (!unsaved.has("wake"))
      try {
        enabled = store.getItem(prefix + "wake") !== "off";
      } catch {}
  }
  refresh();
  return {
    shots,
    refresh,
    get temporary() {
      return unsaved.size > 0;
    },
    get complete() {
      return complete();
    },
    get rareUnlocked() {
      return rareUnlocked();
    },
    get wake() {
      return complete() && enabled;
    },
    wear(value) {
      if (complete()) {
        enabled = !!value;
        save("wake", enabled ? "on" : "off");
      }
    },
    next() {
      return subjects.find((a) => !shots.has(a.id)) || null;
    },
    keep(plate) {
      let a = slots.find((item) => item.id === plate.id);
      if (!a || !valid(plate, a) || (a === rare && !rareUnlocked()))
        return null;
      restore(a);
      const best = shots.get(a.id);
      if (
        best?.stars > plate.stars ||
        (best?.protected === true && best.stars === plate.stars)
      )
        a = slots.at(-1);
      put(print(a, plate));
      return a.id;
    },
  };
}
