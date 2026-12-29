import { level } from './mastery.js';
export const gardenOf = (p) => p.farm ?? { rev: 0, beds: [null, null, null], picked: {} };
export const complete = (book, p) => book.garden.album.every((k) => p.farm?.picked[k] > 0);
export const left = (b, now) => Math.max(0, b.due - now);
export function phase(b, now) {
  if (!b) return 'Empty';
  if (now >= b.due) return 'Ready';
  const f = (now - b.start) / (b.due - b.start);
  return f < 0.15 ? 'Seed' : f < 0.43 ? 'Sprout' : f < 0.78 ? 'Growing' : 'Flowering';
}
const error = (message) => ({ error: message });
export function validateGarden(book) {
  const { seeds, album, station } = book.garden;
  const check = (ok, k) => {
    if (!ok) throw Error('Invalid garden entry: ' + k);
  };
  check(
    book.stations.some(
      (s) =>
        s.id === station &&
        s.kind === 'garden' &&
        s.actions.includes('farm') &&
        s.w > 0 &&
        s.d > 0 &&
        s.reach > s.d / 2 + 0.25,
    ),
    'gate',
  );
  check(
    album.length &&
      album.every((k) => Object.hasOwn(seeds, k)) &&
      new Set(album).size === album.length,
    'album',
  );
  const num = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b;
  for (const [k, f] of Object.entries(seeds))
    check(
      book.items[k] &&
        !book.items[k].raw &&
        num(f.ms, 1000, 86400000) &&
        num(f.yield, 1, book.items[k].limit - 1) &&
        num(f.rounds, 1, 4) &&
        num(f.xp, 1, 500) &&
        num(f.level, 1, book.skills.farming.cap) &&
        num(f.art, 0, 3) &&
        ['root', 'taper', 'vine', 'gourd'].includes(f.form),
      k,
    );
  check(
    Object.values(seeds).some((f) => f.level === 1),
    'starter',
  );
  return book;
}
function planted(k, s, now, round = 1) {
  return { seed: k, start: now, due: now + s.ms, watered: false, helped: false, round };
}
// The room supplies the clock and checks who may pollinate before invoking these rules.
export function grow(book, p, { op, bed, rev, seed }, now) {
  const old = gardenOf(p);
  if (rev !== old.rev) return error('These beds changed. Check the new growth.');
  if (!Number.isInteger(bed) || bed < 0 || bed >= old.beds.length)
    return error('Select a garden bed.');
  const farm = { ...old, rev: old.rev + 1, beds: old.beds.slice() },
    b = old.beds[bed];
  const player = { ...p, farm },
    seeds = book.garden.seeds,
    rank = level(book.skills.farming, p.xp.farming).level;
  if (op === 'sow') {
    if (b) return error('That bed is planted.');
    if (typeof seed !== 'string' || !Object.hasOwn(seeds, seed)) return error('Choose a seed.');
    const spec = seeds[seed];
    if (rank < spec.level) return error(`Requires Farming ${spec.level}.`);
    farm.beds[bed] = planted(seed, spec, now);
    return { player, message: `Planted ${book.items[seed].name}` };
  }
  if (!b) return error('This bed is empty.');
  const k = b.seed,
    s = seeds[k],
    item = book.items[k];
  if (op === 'water' || op === 'pollinate') {
    if (!left(b, now)) return error('Already ripe.');
    if (op === 'pollinate') {
      if (b.helped) return error('Already pollinated.');
      farm.beds[bed] = { ...b, helped: true };
      return { player, message: `Pollinated · +1 ${item.name} at harvest` };
    }
    if (b.watered) return error('Already watered.');
    farm.beds[bed] = { ...b, watered: true, due: now + Math.ceil(left(b, now) / 2) };
    return { player, message: 'Watered · remaining time halved' };
  }
  if (op !== 'harvest') return error('Unknown garden action.');
  if (left(b, now)) return error('Not ready to pick yet.');
  const qty = s.yield + Number(b.helped),
    total = (p.bag[k] ?? 0) + qty;
  if (total > item.limit) return error('Stack full. Bank or eat some first.');
  player.bag = { ...p.bag, [k]: total };
  player.found = p.found.includes(k) ? p.found : [...p.found, k];
  player.xp = { ...p.xp, farming: (p.xp.farming ?? 0) + s.xp };
  farm.picked = { ...old.picked, [k]: (old.picked[k] ?? 0) + 1 };
  farm.beds[bed] = b.round < s.rounds ? planted(k, s, now, b.round + 1) : null;
  let message = `${qty} × ${item.name} · +${s.xp} Farming XP`;
  if (farm.beds[bed]) message += ' · Growing again';
  if (rank < 2 && level(book.skills.farming, player.xp.farming).level >= 2)
    message += ' · Bloom bonnet unlocked';
  if (!complete(book, p) && complete(book, player)) message += ' · Harvest basket unlocked';
  return { player, message };
}
