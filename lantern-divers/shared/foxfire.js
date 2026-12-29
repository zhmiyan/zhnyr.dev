import { dist, lineOpen } from "./world.js";
import { routeTo } from "./navigation.js";
import { notebook } from "./notebook.js";

// Positions are intentionally separated from the earlier beacon activities.
export const foxKey = "lantern-divers/foxfire-v1",
  reach = 2.65;
export const den = {
  name: "Nori’s cove",
  at: [7.8, -4, 6.4],
  color: "#ffbb76",
};
export const shrines = [
  {
    name: "Cinder",
    at: [11.8, -7.2, -4.1],
    color: "#ff9574",
    line: "A cold wick catches. Nori pricks up both ears.",
  },
  {
    name: "Rainbell",
    at: [-6.6, -6.65, -13.5],
    color: "#69ebde",
    line: "A bell answers her collar from across the channel.",
  },
  {
    name: "First Moon",
    at: [-9.4, -3.8, -22.1],
    color: "#c3a4ff",
    line: "The harbor lights come on, one window at a time.",
  },
];
// Room time, not the device clock. Keep a grace margin for the trip from
// the rendered gold cue to the accepted pulse. Blue also always advances.
export function windowAt(ms) {
  const phase = (ms % 6400) / 6400;
  return {
    phase,
    bright: phase >= 0.25 && phase <= 0.75,
    award: phase >= 0.19 && phase <= 0.82,
  };
}
export function score(rows) {
  return {
    gold: rows.filter((r) => r.gold).length,
    relays: rows.filter((r) => r.from !== r.by).length,
  };
}
const seat = (n) => Number.isInteger(n) && n >= 0 && n < 4;
function flight(rows) {
  return (
    Array.isArray(rows) &&
    rows.length === shrines.length &&
    rows.every(
      (r) => r && seat(r.from) && seat(r.by) && typeof r.gold === "boolean",
    )
  );
}
export function foxfire(d, store) {
  let pinned = false,
    lead = null,
    rows = [],
    last = null,
    total = 0,
    best = 0;
  const log = notebook(store, foxKey, [], new Set(), (data) => {
    const valid =
      flight(data.last) && Number.isSafeInteger(data.total) && data.total > 0;
    last = valid
      ? data.last.map(({ from, by, gold }) => ({ from, by, gold }))
      : null;
    total = valid ? data.total : 0;
    best = valid
      ? Math.max(
          score(last).gold,
          Number.isInteger(data.best) &&
            data.best >= 0 &&
            data.best <= shrines.length
            ? data.best
            : 0,
        )
      : 0;
  });
  const done = () => rows.length === shrines.length;
  const refuge = () => shrines[rows.length - 1] ?? den;
  const current = () => (lead && !done() ? shrines[rows.length] : refuge());
  const near = (p, at) => dist(p, at) <= reach && lineOpen(d, p, at);
  const diver = (s, i) => s.crew.find((m) => m.slot === i);
  function action(s, by = s.you, at = diver(s, by)?.pos) {
    if (done() || s.quest || !at || !near(at, current().at)) return null;
    if (!lead) return "Call";
    const holder = diver(s, lead.slot);
    if (!holder || holder.warp !== lead.warp || !near(holder.pos, current().at))
      return "Wait";
    return "Light";
  }
  function observe(s, event) {
    if (done()) return;
    const holder = lead && diver(s, lead.slot);
    if (lead && (s.quest || !holder || holder.warp !== lead.warp)) {
      lead = null;
      event.fox = { kind: "safe", at: refuge() };
      return;
    }
    // Every crew client receives the same ordered room echoes. Pinning only
    // changes bearings, so a second diver can join the escort halfway through.
    if (s.quest || (!pinned && s.mode !== "crew")) return;
    const e = event.echo;
    if (!e) return;
    const who = diver(s, e.by);
    if (!who) return;
    const act = action(s, e.by, e.at);
    if (!act || act === "Wait") return;
    const at = current(),
      next = { slot: e.by, warp: who.warp };
    if (act === "Call") {
      lead = next;
      event.fox = { kind: "call", at, by: e.by };
      return;
    }
    // Expedition gives every beacon exactly 8 seconds, even when a client's
    // render thread falls behind. Score the emission, not local receipt time.
    const row = {
      from: lead.slot,
      by: e.by,
      gold: windowAt(e.until - 8000).award,
    };
    rows.push(row);
    lead = done() ? null : next;
    event.fox = {
      kind: done() ? "home" : "light",
      at,
      ...row,
      relay: row.from !== row.by,
    };
    if (done()) {
      log.refresh();
      last = rows.map((r) => ({ ...r }));
      total = Math.min(total + 1, Number.MAX_SAFE_INTEGER);
      best = Math.max(best, score(last).gold);
      log.save({ last, total, best });
    }
  }
  function describe(s) {
    if (done())
      return "Nori made it home! Open the Foxfire map for your print. Meet her in Pocket Reef after leaving this dive.";
    if (!lead)
      return `Swim within ${reach} m of ${current().name} and pulse to call Nori. ${rows.length ? "Your lit shrines are safe." : "She follows the first caller."}`;
    const who =
      lead.slot === s.you
        ? "Nori is following you"
        : `D${lead.slot + 1} is guiding Nori`;
    if (action(s) === "Wait")
      return `Wait for D${lead.slot + 1} and Nori here. Pulse when they arrive to take the lead.`;
    return `${who}. ${s.crew.length > 1 ? "Meet at the shrine. The diver who lights it leads next." : "Pulse at the shrine."} Gold timing is optional.`;
  }
  return {
    observe,
    action,
    describe,
    refresh: log.refresh,
    follow(on) {
      pinned = !!on;
    },
    reset() {
      pinned = false;
      lead = null;
      rows = [];
    },
    target(s, pos) {
      const next = current();
      return {
        ...routeTo(d, pos, {
          at: next.at,
          label: done() ? "Nori is home" : next.name,
        }),
        fox: done()
          ? "done"
          : lead
            ? String(rows.length)
            : "call-" + rows.length,
      };
    },
    get pinned() {
      return pinned;
    },
    get current() {
      return current();
    },
    get rows() {
      return rows;
    },
    get done() {
      return done();
    },
    get leader() {
      return lead?.slot ?? null;
    },
    get step() {
      return rows.length;
    },
    get last() {
      return last;
    },
    get total() {
      return total;
    },
    get best() {
      return best;
    },
  };
}

// Keep the approach marker fixed. Only the illustration swims aside to clear
// the diver in an over-the-shoulder view, tapering off in the distance.
export function foxFrame(aspect, escorting, done, distance) {
  const fit = Math.min(1, aspect * 1.36),
    rise = Math.max(0, Math.min(1, (8 - distance) / 4));
  return {
    back: 5.75,
    shoulder: 1.36 * fit,
    side: fit * (escorting ? 2.72 : 2.04 * rise),
    size: fit * (escorting ? 1.58 : done ? 2.55 : 2.26),
  };
}
