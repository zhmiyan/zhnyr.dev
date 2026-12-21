import { recipes, dyes as finishes, spots } from '../content/lantern.js';
import { items, plans } from '../content/world.js';
import portrait from './lanternwake.webp';
import { el, icon, note, line, detail, row, link } from './ui.js';
import { layout } from '../core/workshop.js';
import { freeTrip } from '../core/home.js';
import { canSteer } from '../core/flight.js';
const entries = Object.entries;
const affordable = (h, cost) => entries(cost).every(([k, n]) => h.bag[k] >= n);
const price = (h, cost) =>
  entries(cost)
    .map(([k, n]) => `${items[k]} ${h.bag[k]}/${n}`)
    .join(' · ');
function postcard() {
  const art = el('img', 'postcard');
  art.src = portrait;
  art.alt = 'Luma carries a lantern to Puddle in a moonlit mushroom grove.';
  return art;
}
const back = () => link('Lanternwake', 'festival', 'festival');
const running = (s) => s.flight && !s.flight.end;
export function festival({ h, state, act }) {
  const seen = h.visited.includes('hollow');
  const main =
    seen || running(state)
      ? link(running(state) ? 'Join the flight' : 'Fly a lantern', 'flight', 'flight')
      : h.bag.pie
        ? act(
            freeTrip(h, 'hollow') ? 'Free ride to the Hollow' : 'Feed Puddle a pocket pie',
            'travel',
            { id: 'hollow' },
          )
        : link('Bake a pocket pie', 'kitchen', 'pie');
  main.className = 'green';
  return [
    postcard(),
    el('h3', 'letter', seen ? 'The night of a thousand wishes' : 'A letter from Luma'),
    note(
      seen
        ? `“Every light up there is somebody’s wish. Keep a little silk for your own.”`
        : '“I left a hundred lights along the trail, but your snail slept through them all. Does he like pie?”',
    ),
    main,
    !seen && !running(state)
      ? note('A potato and a carrot make one pie. Visit Glowcap Hollow once to fly from anywhere.')
      : line(
          icon('silk'),
          detail(
            `${h.bag.silk} Glimmer silk`,
            `${h.flights} successful flights · Best ${h.best}/14`,
          ),
        ),
    line(link('Kitchen', 'kitchen', 'kitchen'), link('Shell dyes', 'dyes', 'dyes')),
    line(link('Workshop', 'shop', 'shop'), link('Arrange', 'arrange', 'arrange')),
    h.lanterns ? note('Your wish lanterns will drift along until your next trip.') : null,
  ].filter(Boolean);
}
export function kitchen({ h, act, now }) {
  const status =
    h.pet === 'hollow'
      ? 'Luma is helping. Every recipe makes two!'
      : 'Cook at home. Luma doubles each batch while she’s with you.';
  return [
    note(status),
    ...entries(recipes).map(([id, r]) => {
      const n = h.bag[id];
      const active = {
        tea: h.tea ? `Tea · ${h.tea} gathers left` : null,
        soup: h.warm ? 'Soup · +2 sparks next vault' : null,
        taffy: h.pass ? `Taffy · ${h.pass} free rides left` : null,
        chowder: h.chowder ? `Chowder · ${h.chowder} pearl catches left` : null,
      };
      const serve =
        id === 'pie'
          ? h.place === 'hollow'
            ? note('Already in the Hollow.')
            : act(
                freeTrip(h, 'hollow')
                  ? 'Free ride → Glowcap Hollow'
                  : 'Feed Puddle → Glowcap Hollow',
                'travel',
                { id: 'hollow' },
              )
          : act(
              id === 'tea' ? 'Drink' : 'Eat',
              'eat',
              { id },
              !active[id] && (id !== 'bun' || h.beds.some((b) => b && b.ready > now)),
              'gold',
            );
      const effect = active[id] || r.effect;
      return el(
        'section',
        'dish',
        line(
          icon(id),
          detail(`${r.name} × ${n}`, price(h, r.cost)),
          act('Cook', 'cook', { id }, affordable(h, r.cost)),
        ),
        note(effect),
        n ? serve : null,
      );
    }),
    line(
      link('Garden', 'garden', 'garden'),
      link('Map', 'map', 'map'),
      link('Fish', 'fish', 'fish'),
    ),
    back(),
  ];
}
export function dyes({ h, act }) {
  return [
    line(
      icon('silk'),
      el('strong', '', `${h.bag.silk} Glimmer silk`),
      link('Fly', 'flight', 'flight'),
    ),
    note('Dye a shell once. Switch between your colors for free.'),
    ...entries(finishes).map(([id, d]) => {
      const owned = h.dyes.includes(id),
        wearing = h.dye === id;
      const swatch = el('span', 'swatch ' + id, icon('shell'));
      return row(
        swatch,
        detail(d.name, owned ? 'Yours' : price(h, d.cost)),
        act(
          wearing ? 'Wearing' : owned ? 'Wear' : 'Dye',
          'dye',
          { id },
          !wearing && (owned || affordable(h, d.cost)),
        ),
      );
    }),
    back(),
  ];
}
export function arrange({ h, act, draft, refresh }) {
  if (!h.built.length)
    return [
      note('Build your first decoration to give it a home on the shell.'),
      link('Workshop', 'shop', 'shop'),
    ];
  const id = h.built.includes(draft.piece) ? draft.piece : h.built[0];
  const list = el(
    'select',
    'piece',
    ...h.built.map((k) => new Option(plans[k].name + (h.shown.includes(k) ? '' : ' · packed'), k)),
  );
  list.value = id;
  list.setAttribute('aria-label', 'Choose decoration');
  list.onchange = () => {
    draft.piece = list.value;
    refresh();
  };
  const filled = entries(layout(h));
  function pad(slot) {
    const piece = filled.find(([, key]) => key === slot)?.[0];
    const b = act('', 'place', { id, slot }, !piece, 'pad');
    b.setAttribute('aria-pressed', String(piece === id));
    b.append(
      icon(piece || 'move'),
      el('strong', '', spots[slot]),
      el('small', '', piece ? plans[piece].name : 'Open'),
    );
    return b;
  }
  return [
    note(
      'Pick a decoration, then tap an open spot. Pack a piece to free its spot. Moving is free.',
    ),
    list,
    el(
      'div',
      'deck-map',
      line(pad('sky'), pad('ridge')),
      line(pad('west'), icon('home'), icon('garden'), pad('east')),
      line(pad('porch'), pad('bank')),
    ),
    line(
      act(
        h.shown.includes(id) ? 'Pack' : 'Display',
        'toggle',
        { id },
        h.shown.includes(id) || filled.length < Object.keys(spots).length,
      ),
      link('Workshop', 'shop', 'shop'),
    ),
  ];
}
function board(f, act) {
  const step = f.path.length;
  const sky = el('div', 'sky-board');
  sky.dataset.step = step;
  for (let i = f.rows.length - 1; i >= 0; i--) {
    const active = i === step;
    sky.append(
      el(
        'div',
        'sky-row' + (active ? ' aim' : ''),
        ...f.rows[i].map((v, col) => {
          const jump = Math.abs(col - f.col) === 2;
          const enabled = active && canSteer(f, col);
          const here = i === step - 1 && col === f.col,
            passed = i < step;
          const name = here
            ? 'flight'
            : passed && f.path[i] === col
              ? 'check'
              : v === 2
                ? 'Star'
                : v === 1
                  ? 'Spark'
                  : v < 0
                    ? 'storm'
                    : 'dot';
          const tile = active
            ? act('', 'steer', { step, id: f.id, col }, enabled, 'lane')
            : el('span', 'lane');
          tile.dataset.col = col;
          tile.dataset.val = v;
          tile.classList.toggle('past', passed);
          tile.classList.toggle('wick', here);
          tile.classList.toggle('trace', passed && f.path[i] === col);
          if (active)
            tile.setAttribute(
              'aria-label',
              `Lane ${col + 1}: ${v} light${enabled && jump ? ', use gust' : ''}`,
            );
          tile.append(icon(name));
          if (enabled && jump) tile.append(el('small', '', icon('wind')));
          return tile;
        }),
      ),
    );
  }
  if (!step) sky.append(el('div', 'launch-pad', icon('flight')));
  return sky;
}
export function flight({ h, state: s, act }) {
  const f = s.flight,
    seen = h.visited.includes('hollow');
  if (running(s)) {
    if (!s.linked && f.owner !== s.seat)
      return [
        note('Your neighbor is flying. Build a bridge to steer together.'),
        link('Caravan', 'crew', 'crew'),
      ];
    const moves = f.moves[s.seat],
      peer = f.moves[1 - s.seat];
    return [
      line(
        icon('flight'),
        detail(
          `${f.score} light · ${f.path.length}/7`,
          f.gust ? 'Gust ready · jump two lanes' : 'Gust spent · one lane at a time',
        ),
        link('Back', 'festival'),
      ),
      board(f, act),
      el(
        'div',
        'legend',
        icon('Star'),
        '+2',
        icon('Spark'),
        '+1',
        icon('storm'),
        '−2',
        icon('wind'),
        'Gust',
      ),
      note('Tap a lane in the bright row. Rise to 5, 8 or 11 light for 1, 2 or 3 silk.'),
      s.linked
        ? note(`You ${moves} · Neighbor ${peer} · Steer twice each for +1 silk on a win.`)
        : null,
    ].filter(Boolean);
  }
  const result = [];
  if (f?.end) {
    const earned = f.moves[s.seat] ? f.end.silk : 0;
    const badge = el(
      'div',
      'flight-result',
      icon(earned ? 'award' : 'flight'),
      detail(
        earned ? `+${earned} Glimmer silk` : f.end.silk ? 'Your neighbor flew!' : 'A soft landing',
        `${f.score}/14 light${earned && f.end.relay ? ' · Relay bonus included' : ''}`,
      ),
    );
    badge.dataset.silk = earned;
    result.push(badge, link('Shell dyes', 'dyes', 'dyes'));
  } else result.push(postcard());
  if (!seen)
    return [
      ...result,
      note('Visit Glowcap Hollow to launch, or help steer a neighbor’s lantern after they launch.'),
      back(),
    ];
  return [
    ...result,
    act(f ? 'Fly again' : 'Launch lantern', 'launch'),
    note(
      'Choose a path up the sky. Tap straight or one lane to either side. A gust lets you jump two lanes once. No timer.',
    ),
    note('Gold stars give 2 light, blue sparks give 1. Storms take 2. Reach 5 light to earn silk.'),
    s.room
      ? note(
          'Build a bridge to share the controls. Each pilot who steers earns silk on a win. Steer twice each for a relay bonus.',
        )
      : null,
    back(),
  ].filter(Boolean);
}
