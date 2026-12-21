import { items, places, crops, plans } from '../content/world.js';
import { biteWindow } from '../core/home.js';
import { goal } from './guide.js';
import { el, detail, icon, line, row, note, link } from './ui.js';
const entries = Object.entries;
const seconds = (ms) => Math.max(0, Math.ceil(ms / 1000));
export function garden({ h, act, now }) {
  return [
    note('Seeds are free. Take a trip to ripen every bed at once.'),
    ...h.beds.map((bed, slot) => {
      const title = `Bed ${slot + 1} · `;
      if (!bed)
        return el(
          'div',
          'soil',
          detail(title + 'Empty', 'Plant a seed'),
          line(
            ...entries(crops).map(([id, c]) => act(c.name, 'plant', { slot, id }, true, 'seed')),
          ),
        );
      const wait = seconds(bed.ready - now);
      return row(
        icon(bed.id),
        detail(title + items[bed.id], wait ? `Growing · ${wait}s` : 'Ready to pick'),
        act('Harvest', 'harvest', { slot }, !wait),
      );
    }),
  ];
}
export function trail({ h, act, now }) {
  const place = places[h.place],
    wait = seconds(h.forage - now);
  return [
    note(`${place.name} · ${place.sky}`),
    row(
      icon(place.find),
      detail(items[place.find], `In bag: ${h.bag[place.find]}`),
      act(wait ? `${wait}s` : 'Gather', 'gather', {}, !wait),
    ),
    el('h3', '', 'Trail friends'),
    ...entries(places).map(([id, p]) => {
      const owned = h.friends.includes(id),
        near = id === h.place;
      return row(
        icon(owned ? 'heart' : id),
        detail(
          p.buddy,
          owned ? p.perk : near ? `Likes ${items[p.treat]} · ${h.bag[p.treat]} in bag` : p.name,
        ),
        owned
          ? act(h.pet === id ? 'With you' : 'Call', 'call', { id }, h.pet !== id)
          : near
            ? act('Befriend', 'tame', {}, !!h.bag[p.treat])
            : link('Map', 'map'),
      );
    }),
  ];
}
export function map({ h, act }) {
  return [
    note('Choose a meal for Puddle. One bite takes your whole village to a new place.'),
    ...entries(places).map(([id, p]) =>
      row(
        icon(id),
        detail(p.name, `${p.sky} · ${items[p.find]}`),
        id === h.place
          ? el('b', 'here', 'Here')
          : act(`${items[p.meal]} × ${h.bag[p.meal]}`, 'travel', { id }, !!h.bag[p.meal]),
      ),
    ),
    line(link('Grow food', 'garden', 'garden'), link('Fish', 'fish', 'fish')),
  ];
}
export function shop({ h, act }) {
  return [
    note('Build once. Pack decorations away or put them back for free.'),
    ...entries(plans).map(([id, p]) => {
      const made = h.built.includes(id),
        can = entries(p.cost).every(([k, n]) => h.bag[k] >= n);
      const cost = entries(p.cost)
        .map(([k, n]) => `${items[k]} ${h.bag[k]}/${n}`)
        .join(' · ');
      return row(
        icon(id),
        detail(p.name, `${made ? '' : cost} ${p.effect || ''}`),
        made
          ? act(h.shown.includes(id) ? 'Pack' : 'Display', 'toggle', { id }, true, '')
          : act('Build', 'make', { id }, can),
      );
    }),
    line(link('Supplies', 'bag', 'bag'), link('Gather', 'trail', 'trail')),
  ];
}
export function bag({ h }) {
  const [task, panel] = goal(h);
  return [
    line(
      icon('book'),
      detail(
        `Day ${h.day}`,
        `${h.visited.length} places · ${h.friends.length} friends · ${h.stats.ruins} vaults`,
      ),
    ),
    panel !== 'bag'
      ? link(task, panel, 'next')
      : note('The beacon is lit. Your village has a story in every valley.'),
    el(
      'div',
      'bag',
      ...entries(items).map(([id, label]) =>
        line(icon(id), el('span', '', label), el('b', '', h.bag[id])),
      ),
    ),
    note(
      'Potatoes, carrots and sunberries grow in the garden. Find wood in Clover Vale, reeds at Ripplemere, honey in Honeywood, opals in the Crags and star shards in the ruins.',
    ),
  ];
}
export function fish({ h, act, now }) {
  const age = now - h.bite,
    live = h.bite && age <= biteWindow,
    bite = live && age >= 0;
  return [
    el(
      'div',
      `pond ${bite ? 'bite' : ''}`,
      icon('fish'),
      el(
        'strong',
        '',
        bite ? 'Splash!' : live ? 'Watch the float…' : h.bite ? 'It swam away!' : 'Moonfin pool',
      ),
      el('div', 'float'),
    ),
    note('Cast anywhere. When the float dips and the water turns gold, reel in!'),
    live
      ? act(bite ? 'Reel in!' : 'Reel early', 'reel', {}, true, bite ? 'gold' : '')
      : act('Cast line', 'cast'),
    note(`${h.bag.fish} in your bag · ${h.stats.fish} caught so far`),
  ];
}
