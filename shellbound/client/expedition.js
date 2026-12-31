import { spots } from '../content/lantern.js';
import { items, places, plans } from '../content/world.js';
import { symbols } from '../core/ruins.js';
import { el, button, line, row, detail, link, icon, note } from './ui.js';
export function ruin({ state, act }) {
  const r = state.ruin;
  if (!r || r.end) {
    const msg = !r
      ? 'The sleeping vault'
      : r.end === 'won'
        ? 'A star restored!'
        : 'Your light went out';
    return [
      el('div', 'vault', icon(r?.end === 'won' ? 'relic' : 'ruin'), el('strong', '', msg)),
      note(
        'Match all five pairs before your lantern goes dark. Each miss costs a spark. Win a star shard for every traveler.',
      ),
      state.room ? note('Both players see and turn the same stones. Open Ruins together.') : null,
      state.home.warm ? note('Glow soup ready · open this vault for +2 sparks.') : null,
      act(r ? 'Try again' : 'Enter ruins', 'enter'),
    ].filter(Boolean);
  }
  return [
    line(
      icon('lamp'),
      el('b', '', `${r.light} sparks`),
      el('span', '', `${r.found.length / 2} / ${symbols.length} pairs`),
    ),
    el(
      'div',
      'stones',
      ...r.tiles.map((name, slot) => {
        const found = r.found.includes(slot),
          b = act(
            '',
            'flip',
            { slot, id: r.id, turn: r.turn },
            !found && !(r.open.length === 1 && r.open[0] === slot),
            found ? 'matched' : name ? 'gold' : 'stone',
          );
        b.append(icon(name || 'relic'));
        b.setAttribute('aria-label', `${slot + 1}: ${name || 'hidden'}`);
        b.dataset.symbol = name || '';
        return b;
      }),
    ),
    note(
      r.open.length === 2
        ? 'Remember their places. Pick any stone to continue.'
        : 'Find two matching symbols. Misses cost a spark.',
    ),
  ];
}
function choose(label, keys, prior) {
  const s = el('select', '', ...keys.map((k) => new Option(items[k], k)));
  s.setAttribute('aria-label', label);
  if (keys.includes(prior)) s.value = prior;
  return s;
}
export function crew({ state: s, h, act, send, draft }) {
  const head = note(`Caravan ${s.room} · ${s.peer ? '2 / 2' : '1 / 2'}`);
  if (!s.peer)
    return [
      head,
      note(
        'Your trail is public. A friend can choose Play together and join this caravan while you play.',
      ),
    ];
  const contents = [
    head,
    line(
      icon('snail'),
      detail(
        `Neighbor · ${places[s.peer.place].name}`,
        s.peer.shown.length + ' decorations on deck',
      ),
    ),
  ];
  if (!s.linked)
    return [
      ...contents,
      note('Set down planks between your homes to visit and trade.'),
      act('Build bridge', 'bridge'),
      link('Explore ruins together', 'ruin', 'ruin'),
    ];
  contents.push(
    line(
      act(s.visiting[s.seat] ? 'Go home' : 'Cross bridge', 'cross'),
      link('Shared ruins', 'ruin', 'ruin'),
    ),
    link(
      s.visiting[s.seat] ? 'Enter neighbor’s cottage' : 'Open cottage · visit & pose',
      'nook',
      'home',
    ),
    link(s.race && !s.race.prize ? 'Open Pocket Derby' : 'Challenge a neighbor', 'derby', 'cup'),
    link(
      s.visiting[s.seat] ? 'Neighbor’s Snailhaven' : 'Snailhaven · visit & give',
      'haven',
      'home',
    ),
    link('Fly the Skywilds together', 'sky', 'sky'),
    link('Share a Gemfall cart', 'grotto', 'dig'),
    link('Dive into Bubble Reef', 'reef', 'lake'),
    link('Cook a café order together', 'cafe', 'cafe'),
    line(link('Roam together', 'roam', 'roam'), link('Bake together', 'oven', 'camp')),
    line(link('Mail', 'mail', 'tide'), link('Sandbar', 'sandbar', 'sandbar')),
    line(link('Walk together', 'walk', 'pet'), link('Lantern flight', 'flight', 'flight')),
    ...s.peer.shown.map((id) => note(`${plans[id].name} · ${spots[s.peer.positions[id]]}`)),
  );
  const o = s.offer;
  if (o) {
    const mine = o.from === s.seat,
      want = mine ? o.give : o.want,
      get = mine ? o.want : o.give;
    contents.push(
      el('h3', '', mine ? 'Your offer' : 'Incoming trade'),
      note(`Give 1 ${items[want]} for 1 ${items[get]}. You have ${h.bag[want]} ${items[want]}.`),
    );
    if (!mine) contents.push(act('Accept', 'accept', { id: o.id }, h.bag[want] > 0));
    contents.push(act(mine ? 'Withdraw' : 'Decline', 'cancel', { id: o.id }, true, ''));
  } else {
    const keys = Object.keys(items),
      owned = keys.filter((k) => h.bag[k]);
    if (!owned.length)
      return [
        ...contents,
        note('Gather a supply first to offer a trade.'),
        link('Gather', 'trail', 'trail'),
      ];
    const give = choose('Give', owned, draft.give),
      want = choose('Receive', keys, draft.want || keys.find((k) => k !== give.value));
    const offer = button(
      'Offer trade',
      () => send({ type: 'offer', give: give.value, want: want.value }),
      'green',
      'swap',
    );
    offer.dataset.act = 'offer';
    function compare() {
      draft.give = give.value;
      draft.want = want.value;
      offer.disabled = give.value === want.value;
      offer.lastChild.textContent = offer.disabled ? 'Choose different items' : 'Offer trade';
    }
    give.onchange = want.onchange = compare;
    compare();
    contents.push(
      note('Swap one item for another. Both players must agree.'),
      row('Give', give),
      row('Receive', want),
      offer,
    );
  }
  return contents;
}
