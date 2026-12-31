import { canToggle } from '../core/workshop.js';
import { hearts } from '../core/camp.js';
import { diaries } from '../content/fireside.js';
import { items, places, plans } from '../content/world.js';
import { biteWindow, freeTrip } from '../core/home.js';
import { goal } from './guide.js';
import { el, detail, icon, line, row, note, link, button } from './ui.js';
const entries = Object.entries;
const seconds = (ms) => Math.max(0, Math.ceil(ms / 1000));
export function trail({ h, act, now }) {
  const place = places[h.place],
    wait = seconds(h.forage - now);
  return [
    note(`${place.name} · ${place.sky}${h.tea ? ' · Tea: +2 for ' + h.tea + ' gathers' : ''}`),
    row(
      icon(place.find),
      detail(items[place.find], `In bag: ${h.bag[place.find]}`),
      act(wait ? `${wait}s` : 'Gather', 'gather', {}, !wait),
    ),
    link('Roam with the little snails', 'roam', 'roam'),
    line(link('Flower walk', 'walk', 'pet'), link('Local delivery', 'post', 'stamp')),
    line(link('Gemfall Grotto', 'grotto', 'dig'), link('Jewel studio', 'studio', 'opal')),
    line(el('h3', '', 'Trail friends'), link('Camp', 'camp', 'camp')),
    ...entries(places).map(([id, p]) => {
      const owned = h.friends.includes(id),
        near = id === h.place;
      return row(
        icon(owned ? 'heart' : id),
        detail(
          p.buddy,
          owned
            ? hearts(h, id) === 3
              ? diaries[id].perk
              : p.perk
            : near
              ? `Likes ${items[p.treat]} · ${h.bag[p.treat]} in bag`
              : p.name,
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
    note(
      h.pass
        ? `Honey taffy · ${h.pass} free return trips left.`
        : 'Choose a meal for Puddle. One bite takes your whole village to a new place.',
    ),
    ...entries(places).map(([id, p]) =>
      row(
        icon(id),
        detail(p.name, `${p.sky} · ${items[p.find]}`),
        id === h.place
          ? el('b', 'here', 'Here')
          : freeTrip(h, id)
            ? act('Free trip', 'travel', { id })
            : act(`${items[p.meal]} × ${h.bag[p.meal]}`, 'travel', { id }, !!h.bag[p.meal]),
      ),
    ),
    line(
      link('Garden', 'garden', 'garden'),
      link('Fish', 'fish', 'fish'),
      link('Cook', 'kitchen', 'kitchen'),
    ),
  ];
}
export function shop({ h, act, draft, refresh, repaint }) {
  return [
    line(link('Arrange', 'arrange', 'arrange'), link('Shell dyes', 'dyes', 'dyes')),
    line(link('Cottage', 'nook', 'home'), link('Indoor crafts', 'cabinet', 'shop')),
    note(
      draft.pin
        ? `Tracking ${plans[draft.pin].name} · tap the pin again to stop.`
        : 'Tap a blueprint icon to track its supplies. Packed pieces keep their perks.',
    ),
    ...entries(plans).map(([id, p]) => {
      const made = h.built.includes(id),
        can = entries(p.cost).every(([k, n]) => h.bag[k] >= n);
      const cost = entries(p.cost)
        .map(([k, n]) => `${items[k]} ${h.bag[k]}/${n}`)
        .join(' · ');
      const pin = button(
        '',
        () => {
          draft.pin = draft.pin === id ? null : id;
          repaint();
          refresh();
        },
        'pin-plan',
        draft.pin === id ? 'pin' : id,
      );
      pin.dataset.pin = id;
      pin.setAttribute('aria-label', `${draft.pin === id ? 'Unpin' : 'Pin'} ${p.name}`);
      pin.setAttribute('aria-pressed', String(draft.pin === id));
      return row(
        made ? icon(id) : pin,
        detail(p.name, `${made ? '' : cost} ${p.effect || ''}`),
        made
          ? canToggle(h, id)
            ? act(h.shown.includes(id) ? 'Pack' : 'Display', 'toggle', { id }, true, '')
            : link('Free a spot', 'arrange')
          : act('Build', 'make', { id }, can),
      );
    }),
    line(link('Supplies', 'bag', 'bag'), link('Gather', 'trail', 'trail')),
  ];
}
export function bag({ h, draft }) {
  const [task, panel] = goal(h, draft.pin);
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
    link('Scout book', 'scoutbook', 'snail'),
    line(link('Gems', 'grotto', 'dig'), link('Jewel studio', 'studio', 'opal')),
    line(link('Cottage', 'nook', 'home'), link('Scrapbook', 'memories', 'book')),
    line(link('Bubble Reef', 'reef', 'lake'), link('Aquarium', 'nursery', 'fish')),
    line(link('Snailhaven', 'haven', 'home'), link('Derby', 'derby', 'cup')),
    line(link('Skywilds', 'sky', 'sky'), link('Flight log', 'hangar', 'book')),
    line(link('Honeybell Café', 'cafe', 'cafe'), link('Guestbook', 'guestbook', 'book')),
    line(link('Moonlit Drift', 'drift', 'Moon'), link('Sky atlas', 'atlas', 'Star')),
    line(link('Flower press', 'album', 'meadow'), link('Stories', 'stories', 'book')),
    el(
      'div',
      'bag',
      ...entries(items).map(([id, label]) =>
        line(icon(id), el('span', '', label), el('b', '', h.bag[id])),
      ),
    ),
    line(link('Kitchen', 'kitchen', 'kitchen'), link('Lanternwake', 'festival', 'festival')),
    line(link('Tidepost', 'tide', 'tide'), link('Fish guide', 'shoals', 'shoals')),
    note(
      'Grow food, including dewmint, in the garden. The map shows where to gather each supply. Win star shards in the ruins and silk in lantern flights.',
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
    line(link('Fish guide', 'shoals', 'shoals'), link('Tidepost', 'tide', 'tide')),
    line(link('Bubble Reef', 'reef', 'lake'), link('Aquarium', 'nursery', 'fish')),
  ];
}
