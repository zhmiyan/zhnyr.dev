import { plans, places } from '../content/world.js';
// Display hints only. Affordability and rewards stay in the command engine.
export function goal(h) {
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
  if (!h.built.length) {
    if (h.bag.reed < 1 && h.place === 'lake') return ['Gather reeds', 'trail'];
    return ['Build a picnic bench', 'shop'];
  }
  const missing = Object.keys(places).find((id) => !h.visited.includes(id));
  if (missing === 'hollow' && !h.bag.pie) return ['Bake a pocket pie', 'kitchen'];
  if (missing === 'cove' && !h.bag.corn) return ['Grow sweetcorn', 'garden'];
  if (missing) return [`Visit ${places[missing].name}`, 'map'];
  if (!h.stats.ruins) return ['Light the old ruins', 'ruin'];
  if (!h.built.includes('tower')) return ['Raise the star beacon', 'shop'];
  if (h.friends.length < Object.keys(places).length) return ['Find every companion', 'trail'];
  if (h.built.length < Object.keys(plans).length) return ['Finish your village', 'shop'];
  return ['Home among the stars', 'bag'];
}
