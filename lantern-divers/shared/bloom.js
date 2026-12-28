import { dist, lineOpen } from "./world.js";
import { notebook } from "./notebook.js";
import { routeTo } from "./navigation.js";

// A reef acts as a landing for one species and a source for the next.
// Every leg can be flown independently; new and returning divers can team up.
export const spring = {
  id: "cup",
  name: "Sun Cup",
  at: [-7, -3.4, 7],
  color: "#ffe180",
};
export const beds = [
  {
    id: "ember",
    name: "Emberlace",
    at: [-12, -10, -5],
    color: "#ff9b73",
    line: "The first branches catch the light. Tiny fry come out to feed.",
  },
  {
    id: "bells",
    name: "Moon Bells",
    at: [-5.6, -13, -21.5],
    color: "#c9a4ff",
    line: "New bells open in the current. They ring without a sound.",
  },
  {
    id: "fan",
    name: "Dawn Fan",
    at: [11, -6, -19],
    color: "#75ffda",
    line: "The last fan unfurls. A shoal of sea sparks follows you home.",
  },
];
beds.forEach((a, i) => {
  a.source = i ? beds[i - 1] : spring;
});
export const gatherReach = 3.4,
  plantReach = 2.5;
export function garden(d, store) {
  const opened = new Set();
  let lit = true,
    pin = null,
    carry = null,
    serial = 0,
    latest = null;
  const journal = notebook(
    store,
    "lantern-divers/bloomtide-v1",
    beds,
    opened,
    (data) => {
      lit = data.lights !== false;
    },
  );
  const save = () => journal.save({ lights: lit });
  const visible = (a, b, r = gatherReach) =>
    dist(a, b) <= r && lineOpen(d, a, b);
  const next = () => beds.find((b) => !opened.has(b.id)) ?? null;
  const holder = (s) => s.crew.find((m) => m.slot === carry?.slot);
  function plot(id) {
    if (id === null) {
      pin = null;
      return true;
    }
    const selected = beds.find((b) => b.id === id);
    if (!selected) return false;
    pin = carry?.bed ?? selected;
    return true;
  }
  function target(s, from) {
    if (!pin || s.quest) return null;
    const m = holder(s);
    if (m && m.slot !== s.you)
      return routeTo(d, from, { at: m.pos, label: `Pollen · D${m.slot + 1}` });
    const q = carry?.bed ?? pin.source;
    return routeTo(d, from, { at: q.at, label: q.name });
  }
  function intent(s, slot, p) {
    if (s.quest || (!pin && s.mode !== "crew")) return null;
    if (carry) {
      const m = holder(s);
      return m && slot !== m.slot && visible(p, m.pos)
        ? { handoff: true, bed: carry.bed }
        : null;
    }
    const bed = beds.find((b) => visible(p, b.source.at));
    return bed ? { bed } : null;
  }
  function action(s) {
    const m = s.crew.find((a) => a.slot === s.you);
    if (!m) return null;
    const pick = intent(s, m.slot, m.pos);
    return !pick ? null : pick.handoff ? "Take pollen" : "Gather";
  }
  // Only fresh room beacons and server positions can move pollen. The shared
  // journey never depends on who has the map open or a local flower unlocked.
  function observe(s, result) {
    if (s.mode !== "crew" && !pin) {
      carry = null;
      return;
    }
    if (carry) {
      const m = holder(s);
      if (!m || m.warp !== carry.warp || s.quest) {
        result.lostSeed = carry.bed;
        carry = null;
      }
    }
    if (s.quest) return;
    const echo = result.echo;
    if (echo) {
      const m = s.crew.find((a) => a.slot === echo.by);
      const pick = m && intent(s, echo.by, echo.at);
      if (pick) {
        carry = { slot: m.slot, warp: m.warp, bed: pick.bed };
        if (pin) pin = pick.bed;
        if (pick.handoff) result.handoff = m.slot;
        else result.seed = pick.bed;
      }
    }
    if (!carry) return;
    const { bed } = carry;
    if (!visible(holder(s).pos, bed.at, plantReach)) return;
    serial++;
    latest = bed;
    result.flower = bed;
    result.freshFlower = !opened.has(bed.id);
    if (result.freshFlower) {
      opened.add(bed.id);
      save();
    }
    if (pin) pin = next();
    carry = null;
  }
  return {
    observe,
    refresh: journal.refresh,
    plot,
    action,
    target,
    opened,
    beds,
    next,
    get serial() {
      return serial;
    },
    get latest() {
      return latest;
    },
    reset() {
      pin = carry = latest = null;
    },
    get pin() {
      return pin;
    },
    get cargo() {
      return carry?.bed ?? null;
    },
    get courier() {
      return carry?.slot ?? null;
    },
    get complete() {
      return opened.size === beds.length;
    },
    get lights() {
      return lit && opened.size === beds.length;
    },
    wear(value) {
      if (opened.size !== beds.length) return false;
      lit = !!value;
      save();
      return true;
    },
  };
}

// A side-on view for the moment of growth. Never move the actual garden or
// change the diver's heading, collision body or reach for the composition.
export function viewGarden(from, dir, right, at, aspect) {
  const gap = dist(from, at);
  if (
    gap < 0.15 ||
    gap > 3.2 ||
    dir.reduce((t, v, i) => t + v * (at[i] - from[i]), 0) < gap * 0.77
  )
    return null;
  const spread = aspect < 0.64 ? 4.24 : 3.5;
  return {
    eye: from.map(
      (v, i) => v + right[i] * spread - dir[i] * 1.46 + (i === 1 ? 1.65 : 0),
    ),
    aim: from.map((v, i) => v + (at[i] - v) * 0.46 + (i === 1 ? 0.11 : 0)),
  };
}
