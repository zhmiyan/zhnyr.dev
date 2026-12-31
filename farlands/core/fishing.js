import { level } from './mastery.js';
const has = (set, k) => typeof k === 'string' && Object.hasOwn(set, k);
export const species = (book, id) =>
  has(book.fishing.species, id) ? book.fishing.species[id] : null;
export function unavailable(book, p, key, site) {
  const f = species(book, key);
  if (!f || site !== f.pier) return 'Choose a fly at the right pier.';
  if (level(book.skills.fishing, p.xp.fishing).level < f.level)
    return `Requires Fishing ${f.level}.`;
  if ((p.bag[key] ?? 0) >= book.items[key].limit) return 'Stack full. Bank or cook some fish.';
  return '';
}
export const lengthLabel = (mm) => `${(mm / 10).toFixed(1)} cm`;
export function land(book, p, key, mm) {
  const f = species(book, key),
    err = unavailable(book, p, key, f?.pier);
  if (err) return { error: err };
  if (!Number.isSafeInteger(mm) || mm < f.min || mm > f.max) return { error: 'Invalid length.' };
  const old = p.angles?.[key] ?? { count: 0, best: 0 },
    best = Math.max(old.best, mm);
  const angles = { ...p.angles, [key]: { count: old.count + 1, best } };
  const xp = { ...p.xp, fishing: (p.xp.fishing ?? 0) + f.xp };
  const player = {
    ...p,
    angles,
    xp,
    bag: { ...p.bag, [key]: (p.bag[key] ?? 0) + 1 },
    found: p.found.includes(key) ? p.found : [...p.found, key],
  };
  const record = mm > old.best;
  let message = `${book.items[key].name} · ${lengthLabel(mm)}${record ? ' · New best!' : ''} · +${f.xp} Fishing XP`;
  const skill = book.skills.fishing;
  if (level(skill, p.xp.fishing).level < 2 && level(skill, xp.fishing).level >= 2)
    message += ' · Reed hat unlocked';
  const album = book.fishing.album;
  if (album.includes(key) && !old.count && album.every((k) => angles[k]?.count))
    message += ' · Moonfin cape unlocked';
  return { player, record, message };
}
export function validateFishing(book) {
  const ok = (c, k) => {
      if (!c) throw Error('Invalid fishing content: ' + k);
    },
    spec = book.fishing;
  const bounded = (n, max) => Number.isSafeInteger(n) && n > 0 && n <= max;
  ok(
    bounded(spec.window, 15000) && bounded(spec.relaxed, 60000) && spec.relaxed >= spec.window,
    'cast times',
  );
  ok(
    spec.album.length &&
      new Set(spec.album).size === spec.album.length &&
      spec.album.every((k) => species(book, k)),
    'album',
  );
  for (const [key, f] of Object.entries(spec.species)) {
    ok(
      book.items[key]?.raw === true &&
        book.stations.some(
          (s) => s.kind === 'pier' && s.id === f.pier && s.actions.includes('fish'),
        ) &&
        f.fly &&
        f.tip &&
        bounded(f.pulls, 5) &&
        bounded(f.level, book.skills.fishing.cap) &&
        bounded(f.min, f.max) &&
        bounded(f.max, 10000) &&
        bounded(f.xp, 1000),
      key,
    );
  }
  for (const [key, item] of Object.entries(book.items))
    if (item.raw && item.shape !== 'mineral') ok(species(book, key), key);
  for (const s of book.stations)
    if (s.kind === 'pier')
      ok(
        Object.values(spec.species).some((f) => f.pier === s.id && f.level === 1) &&
          Math.abs(s.dx) + Math.abs(s.dz) === 1,
        s.id,
      );
  return book;
}
