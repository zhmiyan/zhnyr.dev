import { atDock, airSource } from "./world.js";
import { notebook } from "./notebook.js";

// The boat and the landing glints share the same horizontal coordinates on
// portrait and landscape screens: -1 and +1 are the two edges of the sound.
export const tides = [
  {
    id: "petal",
    name: "Apricot dusk",
    paint: "Rose",
    color: "#ff90a7",
    count: 7,
    need: 4,
    interval: 1.72,
    fall: 2.54,
    wind: 0,
  },
  {
    id: "foam",
    name: "Green current",
    paint: "Seafoam",
    color: "#59ffd8",
    count: 9,
    need: 6,
    interval: 1.43,
    fall: 2.34,
    wind: 0.24,
  },
  {
    id: "iris",
    name: "Midnight rain",
    paint: "Iris",
    color: "#bd9aff",
    count: 11,
    need: 8,
    interval: 1.21,
    fall: 2.12,
    wind: 0.38,
  },
];
const bounded = (x) => Math.min(0.81, Math.max(-0.81, x));
export function canSail(d, s) {
  if (s?.phase !== "dive" || s.quest || s.carrier != null) return false;
  const me = s.crew.find((a) => a.slot === s.you);
  return !!me && atDock(d, me.pos) && !!airSource(d, me.pos);
}
function patterns(wave, random) {
  let previous = -1;
  return Array.from({ length: wave.count }, (_, index) => {
    // Change lanes every time. Announce each wind-shifted landing early.
    let lane = Math.floor(random() * (previous < 0 ? 5 : 4));
    if (previous >= 0 && lane >= previous) lane++;
    previous = lane;
    const x = (lane - 2) * 0.356;
    return {
      index,
      x,
      drift: wave.wind * (x === 0 ? (index % 2 === 0 ? 1 : -1) : -Math.sign(x)),
      at: wave.fall + index * wave.interval,
    };
  });
}
export function starfall(store, random = Math.random) {
  const wins = new Set(),
    best = [0, 0, 0];
  let tint = -1,
    calm = false;
  const journal = notebook(
    store,
    "lantern-divers/starfall-v1",
    tides,
    wins,
    (data) => {
      let gap = false;
      tides.forEach((w, i) => {
        if (!wins.has(w.id)) gap = true;
        if (gap) wins.delete(w.id);
        const v = data.best?.[i];
        best[i] =
          Number.isSafeInteger(v) && v >= 0 && v <= w.count * 200 ? v : 0;
      });
      tint =
        Number.isInteger(data.tint) && data.tint >= 0 && data.tint < wins.size
          ? data.tint
          : -1;
      calm = data.calm === true;
    },
  );
  const save = () => journal.save({ best, tint, calm });
  let phase = "closed",
    index = 0,
    time = 0,
    x = 0,
    goal = 0,
    streak = 0,
    caught = 0,
    score = 0,
    next = 0,
    pulseAt = -10,
    recent = null,
    stars = [],
    newColor = false;
  // A crew request can interrupt either an active or already paused round.
  // Keep its pattern and exact clock in this dive only. The pilot has to
  // reopen it at the mooring; returning to the surface never restarts play.
  const running = () =>
    phase === "sailing" || phase === "paused" || phase === "moored";
  function clear() {
    time = x = goal = streak = caught = score = next = 0;
    pulseAt = -10;
    stars = [];
    recent = null;
    newColor = false;
  }
  function choose(i) {
    if (
      phase === "closed" ||
      running() ||
      !Number.isInteger(i) ||
      i < 0 ||
      i >= tides.length ||
      i > wins.size
    )
      return false;
    index = i;
    clear();
    phase = "ready";
    return true;
  }
  function wear(i) {
    if (!Number.isInteger(i) || i < -1 || i >= wins.size) return false;
    tint = i;
    save();
    return true;
  }
  function tick(seconds) {
    if (phase !== "sailing" || !Number.isFinite(seconds) || seconds <= 0)
      return null;
    // Clamp a background/suspended frame. At the impact instant, not at the
    // end of a late frame, sample the skiff and consume a star exactly once.
    const end = time + Math.min(0.18, seconds) * (calm ? 0.68 : 1),
      star = stars[next];
    const advance = (until) => {
      const travel = (until - time) * 1.92;
      x += Math.max(-travel, Math.min(travel, goal - x));
      time = until;
    };
    if (end < star.at) {
      advance(end);
      return null;
    }
    advance(star.at);
    const pulsing = time - pulseAt < 0.87;
    const hit = Math.abs(x - star.x) <= (pulsing ? 0.49 : calm ? 0.222 : 0.167);
    streak = hit ? streak + 1 : 0;
    const gain = hit ? 100 + Math.min(streak - 1, 5) * 20 : 0;
    score += gain;
    if (hit) caught++;
    recent = { ...star, hit, gain };
    next++;
    if (next === stars.length) {
      const wave = tides[index];
      best[index] = Math.max(best[index], score);
      phase = caught >= wave.need ? "won" : "missed";
      if (phase === "won" && !wins.has(wave.id)) {
        wins.add(wave.id);
        tint = index;
        newColor = true;
      }
      save();
    } else advance(end);
    return recent;
  }
  return {
    refresh: journal.refresh,
    select: choose,
    wear,
    tick,
    moor() {
      if (phase !== "sailing" && phase !== "paused") return false;
      phase = "moored";
      return true;
    },
    open() {
      if (phase === "moored") {
        phase = "paused";
        return true;
      }
      if (phase !== "closed") return false;
      phase = "ready";
      return choose(Math.min(wins.size, tides.length - 1));
    },
    close() {
      clear();
      phase = "closed";
    },
    begin() {
      if (phase === "closed" || running()) return false;
      clear();
      stars = patterns(tides[index], random);
      phase = "sailing";
      return true;
    },
    aim(n) {
      if (phase === "sailing" && Number.isFinite(n)) goal = bounded(n);
    },
    calmSea(b) {
      if (!running()) {
        calm = !!b;
        save();
      }
    },
    pause() {
      if (phase === "sailing") phase = "paused";
    },
    resume() {
      if (phase === "paused") phase = "sailing";
    },
    pulse() {
      if (phase !== "sailing" || time - pulseAt < 3.2) return false;
      pulseAt = time;
      return true;
    },
    get phase() {
      return phase;
    },
    get openNow() {
      return phase !== "closed" && phase !== "moored";
    },
    get calm() {
      return calm;
    },
    get time() {
      return time;
    },
    get x() {
      return x;
    },
    get next() {
      return stars[next];
    },
    get recent() {
      return recent;
    },
    get stars() {
      return stars;
    },
    get cooldown() {
      return Math.max(0, 3.2 - time + pulseAt);
    },
    get field() {
      return Math.max(0, 1 - (time - pulseAt) / 0.87);
    },
    get caught() {
      return caught;
    },
    get streak() {
      return streak;
    },
    get score() {
      return score;
    },
    get index() {
      return index;
    },
    get wave() {
      return tides[index];
    },
    get completed() {
      return wins.size;
    },
    get tint() {
      return tides[tint]?.color ?? null;
    },
    get paint() {
      return tint;
    },
    get newColor() {
      return newColor;
    },
    get best() {
      return best;
    },
  };
}
