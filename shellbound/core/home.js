import { places, items, plans, crops } from '../content/world.js';
import { check, lookup, spend } from './rules.js';
export const biteWindow = 2700;
export const actions = {
  plant(home, { id, slot }, now) {
    const crop = lookup(crops, id);
    check(Number.isInteger(slot) && home.beds[slot] === null, 'Choose an empty bed.');
    home.beds[slot] = {
      id,
      ready: now + crop.seconds * (home.built.includes('mill') ? 500 : 1000),
    };
    return `${crop.name} planted.`;
  },
  gather(home, cmd, now) {
    check(now >= home.forage, 'Give the trail time to refill.');
    const item = places[home.place].find,
      n = home.pet === 'grove' ? 3 : 2;
    home.forage = now + 18000;
    home.bag[item] += n;
    return `+${n} ${items[item]}`;
  },
  make(home, { id }) {
    const plan = lookup(plans, id);
    check(!home.built.includes(id), 'Already made.');
    spend(home, plan.cost);
    home.built.push(id);
    home.shown.push(id);
    return `${plan.name} built!`;
  },
  toggle(home, { id }) {
    check(home.built.includes(id));
    const i = home.shown.indexOf(id);
    if (i < 0) home.shown.push(id);
    else home.shown.splice(i, 1);
    return `${plans[id].name} ${i < 0 ? 'on deck' : 'packed away'}.`;
  },
  tame(home) {
    const place = places[home.place];
    check(!home.friends.includes(home.place));
    spend(home, { [place.treat]: 1 });
    home.friends.push(home.place);
    home.pet = home.place;
    return `${place.buddy} joined you!`;
  },
  call(home, { id }) {
    check(home.friends.includes(id));
    home.pet = id;
    return `Here comes ${places[id].buddy}!`;
  },
  cast(home, cmd, now, draw) {
    check(!home.bite || now > home.bite + biteWindow, 'Line already cast.');
    home.bite = now + 1400 + Math.floor(draw() * 2200);
    return 'Watch the float…';
  },
  reel(home, cmd, now) {
    const elapsed = now - home.bite;
    check(home.bite, 'Cast first.');
    home.bite = 0;
    if (elapsed < 0) return 'Too soon! Wait for the splash.';
    if (elapsed > biteWindow) return 'It got away!';
    const n = home.pet === 'lake' ? 2 : 1;
    home.bag.fish += n;
    home.stats.fish += n;
    return `+${n} Moonfin!`;
  },
  harvest(home, { slot }, now) {
    const bed = home.beds[slot];
    check(Number.isInteger(slot) && bed && now >= bed.ready, 'Not ready yet.');
    const n = home.pet === 'meadow' ? 3 : 2;
    home.beds[slot] = null;
    home.bag[bed.id] += n;
    home.stats.harvest += n;
    return `+${n} ${items[bed.id]}`;
  },
  travel(home, { id }, now) {
    const dest = lookup(places, id);
    check(id !== home.place, 'Already here.');
    spend(home, { [dest.meal]: 1 });
    home.place = id;
    home.day++;
    home.forage = 0;
    home.bite = 0;
    if (!home.visited.includes(id)) home.visited.push(id);
    for (const bed of home.beds) if (bed) bed.ready = now;
    return `Puddle carried you to ${dest.name}!`;
  },
};
