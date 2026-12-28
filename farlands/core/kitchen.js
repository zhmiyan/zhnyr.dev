export function restore(book, player, effects) {
  const stats = { ...player.stats };
  for (const { stat, amount } of effects)
    stats[stat] = Math.min(book.stats[stat].max, stats[stat] + amount);
  return { ...player, stats };
}
export function limit(book, p, id) {
  if (!Object.hasOwn(book.recipes, id)) return 0;
  const r = book.recipes[id];
  return Math.min(
    9,
    book.items[r.output].limit - (p.bag[r.output] || 0),
    ...Object.entries(r.needs).map(([key, n]) => Math.floor((p.bag[key] || 0) / n)),
  );
}
export function level(skill, total = 0) {
  let level = 1,
    need = skill.first,
    points = total;
  while (points >= need && level < skill.cap) {
    points -= need;
    level++;
    need += skill.increment;
  }
  return { level, points: Math.min(points, need), need, max: level === skill.cap };
}
export function prepare(book, p, id, n, kind) {
  if (typeof id !== 'string' || !Object.hasOwn(book.recipes, id))
    return { error: 'Unknown recipe.' };
  const r = book.recipes[id];
  if (!r.stations.includes(kind)) return { error: 'Use the right cooking station.' };
  if (level(book.skills[r.skill], p.xp[r.skill]).level < r.level)
    return { error: `Requires ${book.skills[r.skill].label} ${r.level}.` };
  if (!Number.isInteger(n) || n < 1 || n > limit(book, p, id))
    return { error: 'Check the quantities and free stack space.' };
  const bag = { ...p.bag };
  for (const [key, cost] of Object.entries(r.needs)) {
    bag[key] -= cost * n;
    if (!bag[key]) delete bag[key];
  }
  bag[r.output] = (bag[r.output] || 0) + n;
  const xp = { ...p.xp, [r.skill]: (p.xp[r.skill] || 0) + n * r.xp };
  return {
    player: { ...p, bag, xp, found: p.found.includes(r.output) ? p.found : [...p.found, r.output] },
    ms: r.ms * n,
    message: `${n} × ${book.items[r.output].name} · +${r.xp * n} ${book.skills[r.skill].label} XP`,
  };
}
export function validateHearth(book) {
  const check = (ok, id) => {
    if (!ok) throw Error('Invalid hearth entry: ' + id);
  };
  check(Number.isSafeInteger(book.cycleMs) && book.cycleMs > 0, 'cycle');
  const ids = new Set();
  for (const s of book.stations) {
    check(
      !ids.has(s.id) &&
        Number.isFinite(s.x) &&
        Number.isFinite(s.z) &&
        s.reach > 0 &&
        s.actions.length > 0 &&
        s.actions.every((a) => Object.hasOwn(book.activities, a)),
      s.id,
    );
    ids.add(s.id);
    if (s.actions.includes('talk')) check(Object.hasOwn(book.dialogue, s.dialogue), s.id);
    if (s.actions.includes('cook'))
      check(
        Object.values(book.recipes).some((r) => r.stations.includes(s.kind)),
        s.id,
      );
  }
  for (const [id, line] of Object.entries(book.dialogue))
    for (const [, to] of line.choices)
      check(to.startsWith('@') ? ids.has(to.slice(1)) : Object.hasOwn(book.dialogue, to), id);
  for (const [id, a] of Object.entries(book.activities))
    for (const e of a.effects || []) check(Object.hasOwn(book.stats, e.stat) && e.amount > 0, id);
  for (const [id, r] of Object.entries(book.recipes)) {
    check(
      Object.hasOwn(book.items, r.output) &&
        Object.hasOwn(book.skills, r.skill) &&
        Number.isSafeInteger(r.ms) &&
        r.ms > 0 &&
        Number.isSafeInteger(r.xp) &&
        r.xp > 0 &&
        Number.isInteger(r.level) &&
        r.level > 0 &&
        r.level <= book.skills[r.skill].cap,
      id,
    );
    check(
      Object.keys(r.needs).length &&
        r.stations.length &&
        r.stations.every((kind) =>
          book.stations.some((s) => s.kind === kind && s.actions.includes('cook')),
        ),
      id,
    );
    for (const [key, cost] of Object.entries(r.needs))
      check(
        key !== r.output &&
          Object.hasOwn(book.items, key) &&
          Number.isSafeInteger(cost) &&
          cost > 0,
        id,
      );
  }
  return book;
}
