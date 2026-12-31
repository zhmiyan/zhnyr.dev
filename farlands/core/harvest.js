import { validateQuarry } from './quarry.js';
import { validateGarden } from './garden.js';
import { validateFishing } from './fishing.js';
import { validateRow } from '../world/street.js';
import { validateMarket } from './market.js';
import { restore, validateHearth } from './kitchen.js';
export { level as progress } from './kitchen.js';
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
import { collected, bonus, drainFactor, validateThreads } from './threads.js';
export const crowned = collected;

export function createPlayer(book, name) {
  const stats = Object.fromEntries(
    Object.entries(book.stats).map(([id, value]) => [id, value.start]),
  );
  return { v: 1, name, pos: { ...book.region.spawn }, stats, bag: {}, xp: {}, found: [] };
}

export function validate(book) {
  const require = (condition, label) => {
    if (!condition) throw Error(`Invalid content: ${label}`);
  };
  const positive = (x) => Number.isFinite(x) && x > 0;
  for (const section of [book.items, book.stats, book.skills, book.plants]) {
    for (const id of Object.keys(section))
      require(/^[a-z][a-z0-9-]*$/.test(id) && !(id in Object.prototype), id);
  }
  for (const [id, s] of Object.entries(book.stats))
    require(positive(s.max) && s.start >= 0 && s.start <= s.max && s.drain >= 0, id);
  for (const [id, s] of Object.entries(book.skills))
    require(Number.isInteger(s.cap) && s.cap > 0 && positive(s.first) && s.increment >= 0, id);
  for (const [id, item] of Object.entries(book.items)) {
    require(Number.isInteger(item.limit) &&
      positive(item.limit) &&
      (item.raw === true ? item.effects.length === 0 : item.effects.length > 0), id);
    for (const effect of item.effects)
      require(Object.hasOwn(book.stats, effect.stat) && positive(effect.amount), id);
  }
  for (const [id, p] of Object.entries(book.plants)) {
    require(Object.hasOwn(book.items, p.item) &&
      Object.hasOwn(book.skills, p.skill) &&
      positive(p.xp) &&
      positive(p.regrow), id);
  }
  require(book.wild.length && book.wild.every((k) => Object.hasOwn(book.plants, k)), 'wild plants');
  const ids = new Set();
  for (const [id, kind, x, z] of book.trail) {
    require(!ids.has(id) &&
      Object.hasOwn(book.plants, kind) &&
      Number.isFinite(x) &&
      Number.isFinite(z), id);
    ids.add(id);
  }
  for (const id of book.collection.goal)
    require(Object.values(book.plants).some((p) => p.item === id), id);
  validateQuarry(book);
  return validateGarden(
    validateFishing(validateRow(validateThreads(validateMarket(validateHearth(book))))),
  );
}

export function drain(book, player, seconds) {
  const stats = { ...player.stats };
  for (const [id, s] of Object.entries(book.stats)) {
    const regen = s.regen && player.stats[s.needs] >= 20 && player.stats.sleep >= 20 ? s.regen : 0;
    stats[id] = Math.min(
      s.max,
      Math.max(0, stats[id] + (regen - s.drain * drainFactor(book, player, id)) * seconds),
    );
  }
  return { ...player, stats };
}

export function eat(book, player, id) {
  if (typeof id !== 'string' || !Object.hasOwn(book.items, id) || !player.bag[id])
    return { error: 'Not in your satchel.' };
  if (book.items[id].shape === 'mineral') return { error: 'Take stones to Facet House or Nell.' };
  if (book.items[id].raw) return { error: 'Cook your catch before eating.' };
  const bag = { ...player.bag };
  const { stats } = restore(book, player, book.items[id].effects);
  if (!Object.keys(stats).some((k) => stats[k] > player.stats[k]))
    return { error: 'Already full. Save it for later.' };
  if (!--bag[id]) delete bag[id];
  return { player: { ...player, stats, bag }, notice: { ate: id } };
}

export function forage(book, player, site, readyAt, now) {
  if (!site || distance(player.pos, site) > book.region.reach)
    return { error: 'Move closer to the fruit.' };
  if (readyAt > now) return { error: 'Picked already. Try another bush.' };
  const { item, skill, xp: base, regrow } = book.plants[site.kind];
  const xp = base + bonus(book, player, skill);
  const count = player.bag[item] ?? 0;
  if (count >= book.items[item].limit)
    return { error: 'Stack full. Bank some at Nell’s Exchange.' };
  const next = {
    ...player,
    bag: { ...player.bag, [item]: count + 1 },
    xp: { ...player.xp, [skill]: (player.xp[skill] ?? 0) + xp },
    found: player.found.includes(item) ? player.found : [...player.found, item],
  };
  return {
    player: next,
    until: now + regrow * 1000,
    notice: { item, skill, xp, prize: !crowned(book, player) && crowned(book, next) },
  };
}
