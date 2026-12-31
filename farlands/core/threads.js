import { complete } from './garden.js';
import { level } from './mastery.js';
export const slots = 3;
export function equip(book, p, slot, id) {
  const group = has(book.threads.gear, slot) && book.threads.gear[slot];
  if (!group || !has(group.options, id) || lock(book, p, group.options[id]))
    return { error: 'Choose unlocked gear for this slot.' };
  return { player: { ...p, gear: { ...p.gear, [slot]: id } } };
}
function amount(book, p, kind, key) {
  if (!p.gear) return 0;
  let n = 0;
  for (const [slot, g] of Object.entries(book.threads.gear)) {
    const id = p.gear[slot];
    if (has(g.options, id) && !lock(book, p, g.options[id])) n += g.options[id][kind]?.[key] || 0;
  }
  return n;
}
export const bonus = (book, p, skill) => amount(book, p, 'xp', skill);
export const drainFactor = (book, p, stat) =>
  1 - Math.min(80, amount(book, p, 'conserve', stat)) / 100;
export function validateThreads(book) {
  const check = (ok, id) => {
    if (!ok) throw Error('Invalid threads entry: ' + id);
  };
  function gate(r, id) {
    if (r)
      check(
        has(book.market.shop, r.purchase) ||
          r.angler === true ||
          r.harvest === true ||
          r.star === true ||
          r.collection === true ||
          (has(book.skills, r.skill) &&
            Number.isInteger(r.level) &&
            r.level > 0 &&
            r.level <= book.skills[r.skill].cap),
        id,
      );
  }
  for (const [id, g] of Object.entries(book.gestures)) {
    check(
      g.label &&
        Number.isSafeInteger(g.ms) &&
        g.ms > 0 &&
        g.ms <= 15000 &&
        !!g.paired === (id === 'duet') &&
        (!g.paired || !g.requires),
      id,
    );
    gate(g.requires, id);
  }
  check(book.gestures.duet?.paired, 'duet');
  const key = (id) => /^[a-z][a-z0-9-]*$/.test(id) && !(id in Object.prototype);
  for (const groups of [book.threads.fields, book.threads.gear])
    for (const [k, g] of Object.entries(groups)) {
      check(key(k) && g.label && has(g.options, g.initial) && !g.options[g.initial].requires, k);
      const color = !!g.options[g.initial].color;
      for (const [id, o] of Object.entries(g.options)) {
        check(key(id) && o.label && (!color || /^#[0-9a-f]{6}$/i.test(o.color)), id);
        gate(o.requires, id);
        for (const [kind, refs, max] of [
          ['xp', book.skills, 30],
          ['conserve', book.stats, 80],
        ]) {
          for (const [target, n] of Object.entries(o[kind] || {}))
            check(
              groups === book.threads.gear &&
                has(refs, target) &&
                Number.isInteger(n) &&
                n > 0 &&
                n <= max,
              id,
            );
        }
      }
    }
  return book;
}
export const collected = (book, p) => book.collection.goal.every((id) => p.found.includes(id));
export const wreath = (book, p) => collected(book, p) && p.look?.wreath !== 'off';
const validSlot = (n) => Number.isInteger(n) && n >= 0 && n < slots;
const has = (set, id) => typeof id === 'string' && Object.hasOwn(set, id);
export function lock(book, p, option) {
  const rule = option.requires;
  if (!rule) return '';
  if (rule.purchase)
    return p.ledger?.bought.includes(rule.purchase)
      ? ''
      : `Nell · ${book.market.shop[rule.purchase].cost} copper`;
  if (rule.star) return p.minerals?.wings ? '' : 'Set three gems at Facet House';
  if (rule.harvest) return complete(book, p) ? '' : 'Grow all four crops';
  if (rule.angler)
    return book.fishing.album.every((k) => p.angles?.[k]?.count > 0) ? '' : 'Catch all four fish';
  if (rule.collection) return collected(book, p) ? '' : 'Collect every fruit';
  const skill = book.skills[rule.skill];
  return level(skill, p.xp[rule.skill]).level >= rule.level ? '' : `${skill.label} ${rule.level}`;
}
// Additive schema-1 defaults. Unedited journals need no bulk rewrite.
export function current(book, p) {
  const result = {};
  for (const [key, field] of Object.entries(book.threads.fields)) {
    const id = p.look?.[key];
    result[key] = has(field.options, id) && !lock(book, p, field.options[id]) ? id : field.initial;
  }
  return result;
}
export function outfit(book, look) {
  return Object.fromEntries(
    Object.entries(look).filter(([k]) => book.threads.fields[k].group !== 'features'),
  );
}
export function dress(book, p, { look, name, slot }) {
  const clean = typeof name === 'string' ? name.normalize('NFC').trim().replace(/\s+/gu, ' ') : '';
  if (!/^[\p{L}\p{N}][\p{L}\p{N}\p{M} '’-]{0,17}$/u.test(clean))
    return { error: 'Use 1–18 letters or numbers, with spaces, apostrophes or hyphens.' };
  const fields = book.threads.fields,
    bad = { error: 'Choose an available style in each row.' };
  if (
    !look ||
    typeof look !== 'object' ||
    Array.isArray(look) ||
    Object.keys(look).length !== Object.keys(fields).length
  )
    return bad;
  const next = {};
  for (const [k, f] of Object.entries(fields)) {
    const id = look[k];
    if (!has(f.options, id) || lock(book, p, f.options[id])) return bad;
    next[k] = id;
  }
  const player = { ...p, name: clean, look: next };
  if (slot !== undefined) {
    if (!validSlot(slot)) return { error: 'Unknown hanger.' };
    player.styles = { ...p.styles, [slot]: outfit(book, next) };
  }
  return { player };
}
export function recall(book, p, slot) {
  const saved = validSlot(slot) && p.styles?.[slot];
  if (!saved) return { error: 'Empty hanger.' };
  const look = current(book, p);
  for (const k of Object.keys(outfit(book, look))) look[k] = saved[k] ?? look[k];
  return dress(book, p, { name: p.name, look });
}
