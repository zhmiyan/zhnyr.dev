export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const crowned = (book, player) =>
  book.collection.goal.every((id) => player.found.includes(id));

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
    require(Number.isInteger(item.limit) && positive(item.limit) && item.effects.length, id);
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
  return book;
}

export function progress(skill, total = 0) {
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

export function drain(book, player, seconds) {
  const stats = { ...player.stats };
  for (const [id, s] of Object.entries(book.stats))
    stats[id] = Math.max(0, stats[id] - s.drain * seconds);
  return { ...player, stats };
}

export function eat(book, player, id) {
  if (typeof id !== 'string' || !Object.hasOwn(book.items, id) || !player.bag[id])
    return { error: 'Not in your satchel.' };
  const bag = { ...player.bag },
    stats = { ...player.stats };
  for (const { stat, amount } of book.items[id].effects)
    stats[stat] = Math.min(book.stats[stat].max, stats[stat] + amount);
  if (!Object.keys(stats).some((k) => stats[k] > player.stats[k]))
    return { error: 'Already full. Save it for later.' };
  if (!--bag[id]) delete bag[id];
  return { player: { ...player, stats, bag }, notice: { ate: id } };
}

export function forage(book, player, site, readyAt, now) {
  if (!site || distance(player.pos, site) > book.region.reach)
    return { error: 'Move closer to the fruit.' };
  if (readyAt > now) return { error: 'Picked already. Try another bush.' };
  const { item, skill, xp, regrow } = book.plants[site.kind];
  const count = player.bag[item] ?? 0;
  if (count >= book.items[item].limit) return { error: 'Stack full. Eat some first.' };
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
