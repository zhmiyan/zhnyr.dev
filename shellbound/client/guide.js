import { plans, places, crops, items } from '../content/world.js';
import { recipes } from '../content/lantern.js';
import { freeTrip } from '../core/home.js';
const ports = Object.keys(places);
export function routeTo(h, id) {
  const port = places[id];
  if (h.place === id) return null;
  if (h.bag[port.meal] || freeTrip(h, id)) return [`Visit ${port.name}`, 'map'];
  return source(h, port.meal);
}
function source(h, key) {
  if (crops[key])
    return [
      h.beds.some((b) => b?.id === key)
        ? `Tend ${items[key].toLowerCase()}`
        : `Grow a ${items[key].toLowerCase()}`,
      'garden',
    ];
  if (key === 'fish') return ['Catch a Moonfin', 'fish'];
  if (key === 'relic') return ['Earn a star shard', 'ruin'];
  if (key === 'silk')
    return h.visited.includes('hollow') ? ['Fly for glimmer silk', 'flight'] : routeTo(h, 'hollow');
  if (recipes[key])
    return (
      supplies(h, recipes[key].cost) || [`Bake a ${recipes[key].name.toLowerCase()}`, 'kitchen']
    );
  const port = ports.find((id) => places[id].find === key);
  return port
    ? routeTo(h, port) || [`Gather ${items[key].toLowerCase()}`, 'trail']
    : ['Check supplies', 'bag'];
}
export function supplies(h, cost) {
  const missing = Object.keys(cost).filter((k) => h.bag[k] < cost[k]);
  if (!missing.length) return null;
  const key = missing.includes(places[h.place].find) ? places[h.place].find : missing[0];
  return source(h, key);
}
// Display hints only. Affordability and rewards stay in the command engine.
export function goal(h, pin) {
  if (Object.hasOwn(plans, pin) && !h.built.includes(pin))
    return supplies(h, plans[pin].cost) || [`Build ${plans[pin].name}`, 'shop'];
  if (h.place === 'cove') {
    if (!h.friends.includes('cove'))
      return [h.bag.conch ? 'Befriend Button' : 'Find a conch', 'trail'];
    if (!h.stamps.includes('cove'))
      return [
        h.bag.conch ? 'Mail Button’s bell' : 'Gather a conch',
        h.bag.conch ? 'post' : 'trail',
      ];
    if (h.hats.length === 1 && h.bag.pearl >= 2) return ['Get a sailor cap', 'hats'];
    if (!h.hunts) return ['Dig for treasure', 'sandbar'];
  }
  if (h.place === 'hollow' && !h.friends.includes('hollow'))
    return [h.bag.cap ? 'Befriend Luma' : 'Gather glowcaps', 'trail'];
  if (h.visited.includes('hollow') && !h.flights) return ['Fly your first lantern', 'flight'];
  if (h.flights && h.dyes.length === 1 && h.bag.silk) return ['Dye Puddle’s shell', 'dyes'];
  if (!h.stats.harvest) return ['Pick your first potatoes', 'garden'];
  if (!h.bag.wood && !h.built.length && h.place === 'meadow') return ['Gather driftwood', 'trail'];
  if (!h.visited.includes('lake'))
    return h.bag.potato ? ['Feed Puddle a potato', 'map'] : ['Grow a potato', 'garden'];
  if (!h.friends.length && h.place === 'lake')
    return h.bag.fish ? ['Befriend Mochi', 'trail'] : ['Catch a fish for Mochi', 'fish'];
  if (!h.built.length) return supplies(h, plans.bench.cost) || ['Build a picnic bench', 'shop'];
  const missing = Object.keys(places).find((id) => !h.visited.includes(id));
  if (missing) return routeTo(h, missing);
  if (!h.stats.ruins) return ['Light the old ruins', 'ruin'];
  if (!h.built.includes('tower'))
    return supplies(h, plans.tower.cost) || ['Raise the star beacon', 'shop'];
  const friend = ports.find((id) => !h.friends.includes(id));
  if (friend) {
    const { treat, buddy } = places[friend];
    return (
      routeTo(h, friend) || (!h.bag[treat] ? source(h, treat) : [`Befriend ${buddy}`, 'trail'])
    );
  }
  const plan = Object.keys(plans).find((id) => !h.built.includes(id));
  if (plan) return goal(h, plan);
  return ['Home among the stars', 'bag'];
}
