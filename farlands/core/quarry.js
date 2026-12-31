import { level } from './mastery.js';
// Each carved channel has two ports: N=1 E=2 S=4 W=8. Curves in the rock
// form a single trail with no touching shortcuts, so the lit prefix can lock.
export const patterns = [
  [4, 5, 9, 10, 11],
  [0, 1, 5, 9, 10, 11],
  [4, 8, 9, 10, 6, 7],
  [8, 4, 0, 1, 2, 6, 10, 11],
  [4, 5, 9, 13, 14, 15],
  [0, 1, 5, 9, 10, 11, 7, 3],
];
const port = (i, j) => ({ '-4': 1, 1: 2, 4: 4, '-1': 8 })[j - i];
export const rotate = (m) => ((m << 1) & 15) | (m >> 3);
export function puzzle(index, flip, rng = Math.random) {
  const path = patterns[index].map((i) => (flip ? (i % 4) + 4 * (3 - Math.floor(i / 4)) : i));
  const cells = Array(16).fill(0);
  path.forEach((k, n) => {
    let m =
      (n === 0 ? 8 : port(k, path[n - 1])) | (n === path.length - 1 ? 2 : port(k, path[n + 1]));
    // Leave occasional connecting runs to discover, not an already solved board.
    let turns =
      n % 2 === 0
        ? 1 + Math.floor(rng() * (rotate(rotate(m)) === m ? 1 : 3))
        : Math.floor(rng() * 4);
    while (turns-- > 0) m = rotate(m);
    cells[k] = m;
  });
  return { cells, start: path[0], end: path.at(-1) };
}
// Follow the non-empty sockets. A wrong outlet remains adjustable, never fixed in a dead end.
export function trace({ cells, start, end }) {
  const lit = [],
    size = cells.filter(Boolean).length;
  let prev = -1,
    k = start;
  while (lit.length < size) {
    const next =
      k === end
        ? null
        : [k - 4, k + 4, k % 4 ? k - 1 : -1, k % 4 !== 3 ? k + 1 : -1].find(
            (j) => j !== prev && cells[j],
          );
    const target = (prev < 0 ? 8 : port(k, prev)) | (k === end ? 2 : port(k, next));
    if (cells[k] !== target) return { lit, next: k, size };
    lit.push(k);
    prev = k;
    k = next;
  }
  return { lit, next: null, size };
}
export function turn(board, k) {
  if (!Number.isInteger(k) || !board.cells[k] || trace(board).lit.includes(k)) return null;
  const cells = board.cells.slice();
  cells[k] = rotate(cells[k]);
  return { ...board, cells };
}
export const record = (p) => p.minerals ?? { rev: 0, dug: {}, cut: {}, wings: false };
export const byItem = (book, key) =>
  Object.entries(book.quarry.seams).find(([, s]) => s.rough === key || s.gem === key);
const mode = (book, p, id) => level(book.skills[id], p.xp[id]).level;
const error = (message) => ({ error: message });
const known = (book, id) => typeof id === 'string' && Object.hasOwn(book.quarry.seams, id);
export function permission(book, p, id) {
  if (!known(book, id)) return 'Choose a seam.';
  const s = book.quarry.seams[id];
  if (mode(book, p, 'mining') < s.level) return `Requires Mining ${s.level}.`;
  if ((p.bag[s.rough] ?? 0) + s.cost > book.items[s.rough].limit)
    return 'Stack full. Bank or refine some first.';
  return '';
}
function add(book, p, item, n, skill, xp, group) {
  const old = record(p),
    stats = old[group],
    minerals = { ...old, rev: old.rev + 1, [group]: { ...stats, [item]: (stats[item] ?? 0) + 1 } };
  const player = {
    ...p,
    minerals,
    found: p.found.includes(item) ? p.found : [...p.found, item],
    bag: { ...p.bag, [item]: (p.bag[item] ?? 0) + n },
    xp: { ...p.xp, [skill]: (p.xp[skill] ?? 0) + xp },
  };
  let message = `${n} × ${book.items[item].name} · +${xp} ${book.skills[skill].label} XP`;
  if (mode(book, p, skill) < 2 && mode(book, player, skill) >= 2)
    message += skill === 'mining' ? ' · Miner’s lamp unlocked' : ' · Sun circlet unlocked';
  return { player, message };
}
export function dig(book, p, id, team) {
  const no = permission(book, p, id);
  if (no) return error(no);
  const s = book.quarry.seams[id],
    n = Math.min(s.cost + (team ? 1 : 0), book.items[s.rough].limit - (p.bag[s.rough] ?? 0));
  return add(book, p, s.rough, n, 'mining', s.gain, 'dug');
}
function spend(player, k, n) {
  const left = player.bag[k] - n;
  if (left) player.bag[k] = left;
  else delete player.bag[k];
}
export function cut(book, p, { op, rev, seam }) {
  const old = record(p);
  if (old.rev !== rev) return error('Your stones changed. Check your bag.');
  if (op === 'set') {
    if (old.wings) return error('Starfall wings already made.');
    if (!book.quarry.setting.every((k) => p.bag[k] >= 1))
      return error('Bring one of each cut gem.');
    const player = { ...p, bag: { ...p.bag }, minerals: { ...old, rev: rev + 1, wings: true } };
    for (const k of book.quarry.setting) spend(player, k, 1);
    return { player, message: 'Starfall wings earned · Wear in Wardrobe → Back' };
  }
  if (op !== 'cut' || !known(book, seam)) return error('Choose a cut.');
  const s = book.quarry.seams[seam];
  if (mode(book, p, 'refining') < s.tier) return error(`Requires Refining ${s.tier}.`);
  if (!(p.bag[s.rough] >= s.cost)) return error(`Bring ${s.cost} × ${book.items[s.rough].name}.`);
  if (p.bag[s.gem] >= book.items[s.gem].limit)
    return error('Stack full. Bank or deliver a gem first.');
  const result = add(book, p, s.gem, 1, 'refining', s.xp, 'cut');
  spend(result.player, s.rough, s.cost);
  return result;
}
export function validateQuarry(book) {
  const { seams, setting, wheel, rest } = book.quarry,
    used = new Set(),
    gems = new Set();
  const check = (ok, key) => {
    if (!ok) throw Error('Invalid quarry entry: ' + key);
  };
  const at = (id, kind) =>
    book.stations.some((s) => s.id === id && s.kind === kind && s.actions.includes('quarry'));
  const num = (n, max) => Number.isSafeInteger(n) && n > 0 && n <= max;
  check(at(wheel, 'lapidary') && num(rest, 60000) && rest >= 1000, 'wheel');
  for (const [id, s] of Object.entries(seams)) {
    check(
      /^[a-z][a-z0-9-]*$/.test(id) &&
        !(id in Object.prototype) &&
        at(id, 'vein') &&
        num(s.level, book.skills.mining.cap) &&
        num(s.tier, book.skills.refining.cap) &&
        num(s.gain, 500) &&
        num(s.xp, 500),
      id,
    );
    for (const k of [s.rough, s.gem]) {
      const item = book.items[k];
      check(
        !used.has(k) &&
          item?.raw &&
          item.shape === 'mineral' &&
          Number.isInteger(item.art) &&
          item.art >= 0 &&
          item.art < 6,
        k,
      );
      used.add(k);
    }
    check(num(s.cost, book.items[s.rough].limit - 1), id);
    gems.add(s.gem);
  }
  for (const [key, item] of Object.entries(book.items))
    if (item.shape === 'mineral')
      check(used.has(key) && !Object.hasOwn(book.fishing.species, key), key);
  for (const station of book.stations)
    if (station.kind === 'vein') check(Object.hasOwn(seams, station.id), station.id);
  check(
    Object.values(seams).some((s) => s.level === 1 && s.tier === 1),
    'starter',
  );
  check(
    setting.length === 3 && setting.every((k) => gems.has(k)) && new Set(setting).size === 3,
    'setting',
  );
  return book;
}
