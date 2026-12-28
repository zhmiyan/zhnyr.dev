import { dist, lineOpen, atDock } from "./world.js";
import { notebook } from "./notebook.js";
// Each return lights a pennant under the pier. The pilot follows the matching
// lamps in reverse order, from the outer harbor back to the ferry bell.
export const lamps = [
  {
    id: "star",
    name: "Pilot’s star",
    at: [-5.5, -5, -16],
    color: "#e2abff",
    line: "Sena sees your guiding star from the far shore.",
  },
  {
    id: "needle",
    name: "East needle",
    at: [6.2, -4.6, -9.5],
    color: "#7fffe6",
    line: "Ivo’s compass swings toward the pier.",
  },
  {
    id: "bell",
    name: "Bell mouth",
    at: [0, -2.75, -0.6],
    color: "#ffbd66",
    line: "Mina is on the pier. Ring the ferry in!",
  },
];
// The boat and checkpoints are personal. A fresh, authoritative crew beacon
// opens a window. Repeated motion snapshots never renew it. Do not store a
// charge, a local clock, a crew identifier or a second copy of the journal.
export function crossing(d, store) {
  let active = false,
    step = 0,
    arrived = false,
    until = 0,
    warp;
  const visited = new Set();
  const book = notebook(
    store,
    "lantern-divers/crossing-v1",
    lamps,
    visited,
    (data) => {
      step = 0;
      while (step < lamps.length && visited.has(lamps[step].id)) step++;
      visited.clear();
      for (const l of lamps.slice(0, step)) visited.add(l.id);
      arrived = step === lamps.length && data.arrived === true;
    },
  );
  const current = () => (active ? (lamps[step] ?? null) : null);
  const eligible = (s) => s?.phase === "dive" && s.chapterDone && !s.quest;
  const swimmer = (s) => s.crew.find((a) => a.slot === s.you);
  const inRange = (p, r = 6) =>
    !!current() && dist(p, current().at) <= r && lineOpen(d, p, current().at);
  function pause() {
    active = false;
    until = 0;
  }
  function begin(s) {
    if (!eligible(s) || active) return false;
    if (arrived) step = 0;
    warp = swimmer(s).warp;
    active = true;
    return true;
  }
  function tick(s, e) {
    if (!active) return;
    if (!eligible(s)) {
      pause();
      return;
    }
    const lamp = current();
    if (!lamp) return;
    const me = swimmer(s);
    if (me.warp !== warp) {
      warp = me.warp;
      until = 0;
      return;
    }
    if (until && until <= s.now) {
      until = 0;
      e.dimmed = lamp;
    }
    if (e.echo && inRange(e.echo.at)) {
      until = e.echo.until;
      e.charged = lamp;
      delete e.dimmed;
    }
    if (until && s.crew.some((m) => inRange(m.pos, 1.65))) {
      step++;
      until = 0;
      e.lamp = lamp;
      if (!arrived) {
        visited.add(lamp.id);
        book.save({ arrived: false });
      }
    }
  }
  function land(s) {
    if (!active || !eligible(s) || current() || !atDock(d, swimmer(s).pos))
      return false;
    pause();
    arrived = true;
    book.save({ arrived: true });
    return true;
  }
  return {
    begin,
    pause,
    tick,
    land,
    refresh: book.refresh,
    inRange,
    stops: lamps,
    get arrived() {
      return arrived;
    },
    get step() {
      return step;
    },
    get active() {
      return active;
    },
    get current() {
      return current();
    },
    get until() {
      return until;
    },
  };
}
