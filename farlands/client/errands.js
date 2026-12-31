import { distance, progress } from '../core/harvest.js';
import { byItem } from '../core/quarry.js';
import { vault } from '../core/market.js';
// Directions for one serving. No reservation: the board stays shared during the trip.
export function errand(book, me, key, sites, delays, now = 0) {
  const stall = book.stations.find((s) => s.id === book.market.station);
  const bag = me.bag,
    bank = vault(book, me);
  if (bag[key]) return { target: stall, step: 'Deliver' };
  const fetch = (id) => ({ target: stall, withdraw: id, step: 'Withdraw ' + book.items[id].name });
  if (bank[key]) return fetch(key);
  const mineral = byItem(book, key);
  if (mineral) {
    const [seam, s] = mineral,
      face = book.stations.find((p) => p.id === seam),
      wheel = book.stations.find((p) => p.id === book.quarry.wheel);
    if (key === s.gem) {
      if ((bag[s.rough] ?? 0) >= s.cost) {
        const low = progress(book.skills.refining, me.xp.refining).level < s.tier;
        return {
          target: wheel,
          seam,
          step: low ? `Needs Refining ${s.tier}` : `Cut ${book.items[s.gem].name}`,
        };
      }
      if (bank[s.rough]) return fetch(s.rough);
    }
    const low = progress(book.skills.mining, me.xp.mining).level < s.level;
    return {
      target: face,
      seam,
      step: low ? `Needs Mining ${s.level}` : `Mine ${book.items[s.rough].name}`,
    };
  }
  const recipe = Object.entries(book.recipes).find(([, r]) => r.output === key);
  const r = recipe?.[1];
  if (r && progress(book.skills[r.skill], me.xp[r.skill]).level < r.level)
    return { target: stall, step: `Needs ${book.skills[r.skill].label} ${r.level}` };
  const missing = Object.entries(r?.needs ?? { [key]: 1 })
    .filter(([k, n]) => (bag[k] ?? 0) < n)
    .map(([k]) => k);
  const held = missing.find((k) => bank[k]);
  if (held) return fetch(held);
  if (!missing.length) {
    const target = book.stations
      .filter((s) => s.actions.includes('cook') && r.stations.includes(s.kind))
      .sort((a, b) => distance(me.pos, a) - distance(me.pos, b))[0];
    return { target, step: 'Cook', recipe: recipe[0] };
  }
  const crop = missing.find((k) => Object.hasOwn(book.garden.seeds, k));
  if (crop) {
    const spec = book.garden.seeds[crop],
      planted = (me.farm?.beds ?? []).filter((b) => b?.seed === crop);
    const task = planted.length
      ? planted.some((b) => b.due <= now)
        ? 'Harvest'
        : 'Growing'
      : 'Plant';
    return {
      target: book.stations.find((s) => s.id === book.garden.station),
      crop,
      step:
        progress(book.skills.farming, me.xp.farming).level < spec.level
          ? `Needs Farming ${spec.level}`
          : `${task} ${book.items[crop].name}`,
    };
  }
  const fish = missing.find((k) => Object.hasOwn(book.fishing.species, k));
  if (fish) {
    const f = book.fishing.species[fish],
      locked = progress(book.skills.fishing, me.xp.fishing).level < f.level;
    return {
      target: book.stations.find((s) => s.id === f.pier),
      fish,
      step: locked ? `Needs Fishing ${f.level}` : `Catch ${book.items[fish].name}`,
    };
  }
  let nearest,
    d = Infinity;
  for (const site of sites) {
    if (delays[site.id] || !missing.includes(book.plants[site.kind].item)) continue;
    const gap = distance(me.pos, site);
    if (gap < d) {
      nearest = site;
      d = gap;
    }
  }
  return nearest
    ? { target: nearest, step: 'Pick ' + book.items[book.plants[nearest.kind].item].name }
    : { target: stall, step: 'Waiting for fruit' };
}
