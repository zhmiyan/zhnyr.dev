import { dist, lineOpen, airSource } from "./world.js";
import { notebook } from "./notebook.js";

// Each puzzle is a permutation. Upper anchors never move. Exchanging two
// bottom floats untangles their ropes without undoing another diver's work.
const pups = [
  {
    id: "saffron",
    pocket: "bell-air",
    name: "Saffron",
    color: "#ffb05d",
    order: [2, 3, 0, 1],
    note: "A bright little tail flicks a thank-you through the bubbles.",
  },
  {
    id: "moss",
    pocket: "wreck-air",
    name: "Moss",
    color: "#69e7be",
    order: [3, 0, 4, 2, 1],
    note: "Moss finishes a shy circle, then slips into your wake.",
  },
  {
    id: "aster",
    pocket: "grotto-air",
    name: "Aster",
    color: "#d7a6ff",
    order: [4, 2, 5, 0, 1, 3],
    note: "Aster unfolds two starry wings. The nursery is safe again.",
  },
];
function exchange(a, i, j) {
  [a[i], a[j]] = [a[j], a[i]];
}
function firstPair(order) {
  const i = order.findIndex((v, k) => v !== k);
  return i < 0 ? null : [i, order.indexOf(i)];
}
// Placing one misplaced anchor at a time splits one cycle per swap. No
// arbitrary swap can split more than one, so this is the minimum, not a timer.
function parFor(start) {
  const a = start.slice();
  let par = 0;
  for (let i = 0; i < a.length; i++)
    if (i !== a[i]) {
      exchange(a, i, a.indexOf(i));
      par++;
    }
  return par;
}
export function netBoard(site) {
  const order = site.order.slice(),
    history = [];
  let assisted = false;
  const legal = (i) => Number.isInteger(i) && i >= 0 && i < order.length;
  return {
    site,
    par: parFor(order),
    get order() {
      return order.slice();
    },
    get moves() {
      return history.length;
    },
    get crossings() {
      let count = 0;
      for (let i = 0; i < order.length; i++)
        for (let j = 0; j < i; j++) if (order[j] > order[i]) count++;
      return count;
    },
    swap(i, j) {
      if (!legal(i) || !legal(j) || i === j) return false;
      exchange(order, i, j);
      history.push([i, j]);
      return true;
    },
    hint: () => firstPair(order),
    get assisted() {
      return assisted;
    },
    // Buddy help is intentional and optional. Keep your final pull yours.
    canHelp() {
      return !assisted && order.filter((v, i) => v !== i).length > 2;
    },
    help() {
      if (!this.canHelp()) return false;
      assisted = true;
      return this.swap(...firstPair(order));
    },
    undo() {
      const last = history.pop();
      if (!last) return false;
      exchange(order, ...last);
      return true;
    },
    reset() {
      history.length = 0;
      order.splice(0, order.length, ...site.order);
    },
  };
}
export function nursery(d, store) {
  const sites = pups.flatMap((pup) => {
    const spring = d.pockets.find((p) => p.id === pup.pocket);
    return spring
      ? [
          {
            ...pup,
            at: spring.at,
            spring: spring.name,
            r: spring.r,
            par: parFor(pup.order),
          },
        ]
      : [];
  });
  const freed = new Set(),
    best = new Map(),
    boards = new Map();
  let pin = null,
    buddy = null;
  const record = notebook(
    store,
    "lantern-divers/ghost-nets-v1",
    sites,
    freed,
    (data) => {
      best.clear();
      buddy = null;
      for (const a of sites) {
        if (!freed.has(a.id)) continue;
        const n = data.best?.[a.id];
        if (Number.isSafeInteger(n) && n >= a.par) best.set(a.id, n);
        if (a.id === data.buddy) buddy = a;
      }
    },
  );
  const save = () =>
    record.save({ best: Object.fromEntries(best), buddy: buddy?.id ?? null });
  const reachable = (s) => {
    if (!pin || s?.phase !== "dive" || s.quest) return false;
    const me = s.crew.find((p) => p.slot === s.you);
    return (
      !!me &&
      airSource(d, me.pos) === pin.spring &&
      dist(me.pos, pin.at) < pin.r &&
      lineOpen(d, me.pos, pin.at)
    );
  };
  function plot(id) {
    if (id === null) {
      pin = null;
      return true;
    }
    const a = sites.find((x) => x.id === id);
    if (!a) return false;
    pin = a;
    return true;
  }
  function open(s) {
    if (!reachable(s)) return null;
    if (!boards.has(pin.id)) boards.set(pin.id, netBoard(pin));
    return boards.get(pin.id);
  }
  function canPull(s) {
    const echo = s?.beacon;
    return !!(
      echo &&
      s.mode === "crew" &&
      echo.by !== s.you &&
      echo.until > s.now &&
      reachable(s) &&
      s.crew.some((p) => p.slot === echo.by) &&
      dist(echo.at, pin.at) <= 4 &&
      lineOpen(d, pin.at, echo.at) &&
      boards.get(pin.id)?.canHelp()
    );
  }
  function keep(s) {
    if (!reachable(s)) return null;
    const a = pin,
      board = boards.get(a.id);
    if (!board || board.crossings) return null;
    if (!freed.has(a.id)) buddy = a;
    freed.add(a.id);
    best.set(a.id, Math.min(board.moves, best.get(a.id) ?? Infinity));
    save();
    boards.delete(a.id);
    pin = null;
    return a;
  }
  return {
    sites,
    freed,
    best,
    reachable,
    plot,
    open,
    keep,
    canPull,
    pull(s) {
      return canPull(s) && boards.get(pin.id).help();
    },
    refresh: record.refresh,
    get perfect() {
      return !!sites.length && sites.every((a) => best.get(a.id) === a.par);
    },
    get buddy() {
      return buddy;
    },
    get pin() {
      return pin;
    },
    next() {
      return sites.find((a) => !freed.has(a.id)) || null;
    },
    resetDive() {
      pin = null;
      boards.clear();
    },
    wear(id) {
      if (id !== null && !freed.has(id)) return false;
      buddy = sites.find((a) => a.id === id) ?? null;
      save();
      return true;
    },
  };
}
