import { walks, size } from '../content/walks.js';
import { places } from '../content/world.js';
import { check, lookup } from './rules.js';

export function ground(w) {
  return walks[w.place].rows.join('');
}
export function flowers(w) {
  const tiles = ground(w);
  return w.path.filter((k) => tiles[k] === '*').length;
}
export function steps(w) {
  if (w.end) return [];
  const tiles = ground(w),
    at = w.path.at(-1);
  return [at - size, at + 1, at + size, at - 1].filter(
    (k) =>
      k >= 0 &&
      k < tiles.length &&
      (Math.abs(k - at) === size || Math.floor(at / size) === Math.floor(k / size)) &&
      !w.path.includes(k) &&
      tiles[k] !== '#' &&
      (tiles[k] !== 'H' || flowers(w) === 3),
  );
}
function checkTurn({ walk: w, linked }, seat, { id, turn }) {
  check(w && !w.end && w.id === id && w.turn === turn, 'The path just changed.');
  check(linked || seat === w.owner, 'Bridge your homes to walk together.');
  return w;
}
function finish(w, homes) {
  const length = w.path.length - 1,
    par = walks[w.place].par,
    supply = places[w.place].find;
  w.end = homes.map((h, i) => {
    if (!w.by.includes(i)) return null;
    const best = h.press[w.place];
    const goods = best ? 0 : 2,
      pearl = length === par && best !== par ? 1 : 0;
    h.press[w.place] = Math.min(best ?? Infinity, length);
    h.bag[supply] += goods;
    h.bag.pearl += pearl;
    return { goods, pearl };
  });
}
export const walking = {
  walk(s, seat, { place }) {
    const trail = lookup(walks, place);
    check(s.homes[seat].place === place, 'Start beside your own home.');
    check(!s.walk || s.walk.end, 'Finish the current walk first.');
    s.walk = {
      id: ++s.serial,
      owner: seat,
      place,
      turn: 0,
      path: [trail.rows.join('').indexOf('S')],
      by: [],
      end: null,
    };
    return null;
  },
  stride(s, seat, cmd) {
    const w = checkTurn(s, seat, cmd);
    check(steps(w).includes(cmd.slot), 'Choose a lit stepping stone.');
    w.path.push(cmd.slot);
    w.by.push(seat);
    w.turn++;
    if (ground(w)[cmd.slot] === 'H') finish(w, s.homes);
    return null;
  },
  putAway(s, seat, cmd) {
    const w = checkTurn(s, seat, cmd);
    check(w.owner === seat, 'Only the leader can end this walk.');
    s.walk = null;
    return 'Back at the ladder.';
  },
  retrace(s, seat, cmd) {
    const w = checkTurn(s, seat, cmd);
    check(w.path.length > 1, 'Already back at the start.');
    w.path.pop();
    w.by.pop();
    w.turn++;
    return null;
  },
};

// Footprints survive a departure. A new neighbor never inherits their credit.
export function departWalk(s, seat) {
  const w = s.walk;
  if (!w) return;
  if (!s.linked && w.owner === seat) {
    s.walk = null;
    return;
  }
  w.by = w.by.map((i) => (i === 1 - seat ? 0 : -1));
  if (w.end) w.end = [w.end[1 - seat] ?? null, null];
  w.owner = 0;
  w.turn++;
}

// Optional local nudge: shortest remaining path on a fixed 5×5 board. Never moves the cat.
export function firefly(w) {
  const tiles = ground(w);
  let best = Infinity,
    next = null;
  function search(path) {
    if (path.length >= best) return;
    if (tiles[path.at(-1)] === 'H') {
      best = path.length;
      next = path[w.path.length] ?? null;
      return;
    }
    for (const slot of steps({ ...w, path })) search([...path, slot]);
  }
  if (!w.end) search(w.path);
  return next;
}
