import { dist, lineOpen } from "./world.js";
import { routeTo } from "./navigation.js";
import { notebook } from "./notebook.js";

export const twinKey = "lantern-divers/twin-lights-v1";
export const reach = 2.65,
  ringReach = 1.85;
export const posts = ["Sun", "Moon"];
export const bridges = [
  {
    name: "Daybreak",
    at: [0, -6.2, -0.75],
    posts: [
      [-12, -4.3, -1.4],
      [9, -2.2, -2.6],
    ],
    tint: "#ffd385",
  },
  {
    name: "Saltglass",
    at: [-10, -10, -7],
    posts: [
      [-11, -13, 2],
      [-12, -9.5, -14],
    ],
    tint: "#7af2e4",
  },
  {
    name: "Vesper",
    at: [1.8, -7.5, -21.7],
    posts: [
      [-2.5, -6.6, -22],
      [7, -10, -22.5],
    ],
    tint: "#dab4ff",
  },
];
const count = (rows) => rows.filter(([a, b]) => a !== b).length;
export function flightStats(rows) {
  const n = new Set(rows.flat()).size;
  return `${count(rows)} / ${bridges.length} DUETS    ·    ${n} CONTRIBUTOR${n === 1 ? "" : "S"}`;
}
function valid(rows) {
  return (
    Array.isArray(rows) &&
    rows.length === bridges.length &&
    rows.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 3 &&
        row.every((n) => Number.isInteger(n) && n >= 0 && n < 4),
    )
  );
}
// In a crew all clients receive the same ordered room beacons and positions.
// A personal pin changes only navigation. No new network intents or rewards.
export function twinLights(d, store) {
  let rows = [],
    lit = [null, null],
    pinned = false,
    inside = new Set(),
    last = null,
    best = 0,
    worn = false,
    total = 0;
  const saved = notebook(store, twinKey, [], new Set(), (data) => {
    const ok =
      valid(data.last) && Number.isSafeInteger(data.total) && data.total > 0;
    last = ok ? data.last : null;
    total = ok ? data.total : 0;
    best =
      ok &&
      Number.isInteger(data.best) &&
      data.best <= bridges.length &&
      data.best >= count(last)
        ? data.best
        : ok
          ? count(last)
          : 0;
    worn = ok && data.worn !== false;
  });
  const save = () => saved.save({ last, best, worn, total });
  const current = () => bridges[rows.length];
  const open = () => lit.every((n) => n != null);
  const nearPoint = (p, q, r) => dist(p, q) <= r && lineOpen(d, p, q);
  function postAt(pos) {
    if (!current() || open()) return null;
    const hit = current().posts.findIndex(
      (at, i) => lit[i] == null && nearPoint(pos, at, reach),
    );
    return hit < 0 ? null : hit;
  }
  function near(s) {
    return s.quest ? null : postAt(s.crew.find((m) => m.slot === s.you).pos);
  }
  function observe(s, event) {
    if (!current() || s.quest || (!pinned && s.mode !== "crew")) return;
    const b = current();
    if (!open()) {
      // event.echo has already passed freshness and deduplication in lantern.
      const e = event.echo;
      if (!e || !s.crew.some((m) => m.slot === e.by)) return;
      const i = postAt(e.at);
      if (i == null) return;
      lit[i] = e.by;
      event.twin = {
        kind: open() ? "link" : "post",
        bridge: b,
        by: e.by,
        side: i,
      };
      if (open())
        inside = new Set(
          s.crew
            .filter((m) => nearPoint(m.pos, b.at, ringReach))
            .map((m) => m.slot),
        );
      return;
    }
    // A spectator already in the arch when it blooms must swim out and back.
    for (const m of s.crew) {
      if (!nearPoint(m.pos, b.at, ringReach)) {
        inside.delete(m.slot);
        continue;
      }
      if (inside.has(m.slot)) continue;
      rows.push([...lit, m.slot]);
      lit = [null, null];
      inside.clear();
      event.twin = {
        kind: current() ? "cross" : "finish",
        bridge: b,
        by: m.slot,
      };
      if (!current()) {
        last = rows.map((row) => row.slice());
        best = Math.max(best, count(last));
        if (!total) worn = true;
        total = Math.min(Number.MAX_SAFE_INTEGER, total + 1);
        save();
      }
      break;
    }
  }
  function goal(s) {
    const b = current();
    if (!b) return { at: d.dock, label: "Twin Lights home", id: "home" };
    if (open())
      return inside.has(s.you)
        ? {
            at: [b.at[0], b.at[1] + 2.5, b.at[2]],
            label: "Leave the arch",
            id: "exit",
          }
        : { at: b.at, label: b.name + " arch", id: "arch" };
    const local = near(s);
    // Alternate roles each span. Either diver can always take the other post.
    const rank = s.crew.findIndex((m) => m.slot === s.you);
    const i =
      local ??
      (lit[0] != null ? 1 : lit[1] != null ? 0 : (rows.length + rank) % 2);
    return { at: b.posts[i], label: posts[i] + " lantern", id: posts[i] };
  }
  function target(s, p) {
    const next = goal(s);
    return { ...routeTo(d, p, next), twin: `${rows.length}:${next.id}` };
  }
  function describe(s) {
    const b = current();
    if (!b)
      return `All three arches crossed · ${count(rows)}/3 duets. Open Twin Lights on the map to keep your flight card and change your moon moth.`;
    if (open())
      return `${b.name} is open. ${inside.has(s.you) ? "Leave the center and swim back in." : s.crew.length > 1 ? "Any diver can swim through the glowing center." : "Swim through the center of the new arch."}`;
    const i = lit.findIndex((n) => n != null);
    if (i >= 0)
      return `${lit[i] === s.you ? "You" : `Diver ${lit[i] + 1}`} lit ${posts[i]}. Pulse at ${posts[1 - i]} next. The first light stays on.`;
    return `${goal(s).label} first. ${s.crew.length > 1 ? "Split up. Light opposite ends for a duet, or let one diver do both." : "Light both ends in any order."} Pulse within ${reach} m.`;
  }
  return {
    observe,
    goal,
    target,
    describe,
    near,
    refresh: saved.refresh,
    reset() {
      pinned = false;
      rows = [];
      lit = [null, null];
      inside.clear();
    },
    follow(value) {
      pinned = !!value;
    },
    wear(on) {
      if (!total) return false;
      worn = !!on;
      save();
      return true;
    },
    get pinned() {
      return pinned;
    },
    get open() {
      return open();
    },
    get step() {
      return rows.length;
    },
    get done() {
      return !current();
    },
    get current() {
      return current();
    },
    get lit() {
      return lit;
    },
    get rows() {
      return rows;
    },
    get duets() {
      return count(rows);
    },
    get best() {
      return best;
    },
    get last() {
      return last;
    },
    get worn() {
      return worn;
    },
    get total() {
      return total;
    },
  };
}
