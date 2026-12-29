import { regular } from './guestbook.js';
import { bonus } from './camp.js';
import { places, items, crops } from '../content/world.js';
import { check, lookup, spend } from './rules.js';
import { logCatch } from './shoals.js';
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
      n = 2 + Number(regular(home, item)) + bonus(home, 'grove') + (home.tea ? 2 : 0);
    if (home.tea) home.tea--;
    home.forage = now + 18000;
    home.bag[item] += n;
    return `+${n} ${items[item]}`;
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
  reel(home, cmd, now, draw) {
    const elapsed = now - home.bite;
    check(home.bite, 'Cast first.');
    home.bite = 0;
    if (elapsed < 0) return 'Too soon! Wait for the splash.';
    if (elapsed > biteWindow) return 'It got away!';
    const n = 1 + bonus(home, 'lake');
    home.bag.fish += n;
    home.stats.fish += n;
    const extra = home.chowder > 0;
    if (extra) {
      home.chowder--;
      home.bag.pearl++;
    }
    const entry = logCatch(home, draw);
    return `+${n} Moonfin!${extra ? ' +1 pearl.' : ''} ${entry}`;
  },
  harvest(home, { slot }, now) {
    const bed = home.beds[slot];
    check(Number.isInteger(slot) && bed && now >= bed.ready, 'Not ready yet.');
    const n = 2 + Number(regular(home, bed.id)) + bonus(home, 'meadow');
    home.beds[slot] = null;
    home.bag[bed.id] += n;
    home.stats.harvest += n;
    return `+${n} ${items[bed.id]}`;
  },
  travel(home, { id }, now) {
    const dest = lookup(places, id);
    check(id !== home.place, 'Already here.');
    if (freeTrip(home, id)) home.pass--;
    else spend(home, { [dest.meal]: 1 });
    home.place = id;
    home.day++;
    home.lanterns = false;
    home.forage = 0;
    home.bite = 0;
    if (!home.visited.includes(id)) home.visited.push(id);
    for (const bed of home.beds) if (bed) bed.ready = now;
    return `Puddle carried you to ${dest.name}!`;
  },
};

export function freeTrip(home, id) {
  return home.pass > 0 && home.visited.includes(id);
}
