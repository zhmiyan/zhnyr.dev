import { menu, tickets, pantry, awnings } from '../content/cafe.js';
import { places, items } from '../content/world.js';
import { dyes } from '../content/lantern.js';
import { stamps, stars, regular } from '../core/guestbook.js';
import { el, link, icon, line, row, note, detail } from './ui.js';
import { counter } from './counter.js';
import art from './honeybell.webp';

function welcome(h, title) {
  const img = el('img');
  img.src = art;
  img.alt = 'A tiny kitten chef passes a stack of pancakes to a bunny.';
  const cover = el(
    'div',
    'tea-card',
    img,
    el('strong', '', title),
    el('small', '', `${stamps(h)} / ${tickets.length} served`),
  );
  cover.dataset.signed = stamps(h);
  return cover;
}
function invite({ act, h }, t) {
  const incoming = t.invite === 'received';
  return [
    welcome(h, menu[t.ticket].name),
    note(
      incoming
        ? 'Your neighbor saved you an apron.'
        : 'Waiting for the other cook. They can join from Café.',
    ),
    note(
      `Both cooks choose at least one layer. Only the inviter can serve, spending one ${items[menu[t.ticket].crop]}. Each cook gets their own stamp and tips.`,
    ),
    incoming ? act('Tie on apron', 'helpCafe', { id: t.id }) : null,
    act(
      incoming ? 'Decline' : 'Cancel invitation',
      'closeCafe',
      { id: t.id, turn: t.turn },
      true,
      '',
    ),
  ].filter(Boolean);
}
export function cafe(ctx) {
  const { h, state, draft, act, refresh } = ctx,
    t = state.tray;
  if (t?.invite) return invite(ctx, t);
  if (t && (!t.prize || draft.served !== t.id)) return counter(ctx, t);
  const book = h.cafe.book;
  const key = draft.ticket ?? tickets.find((k) => !book[k]) ?? tickets[0];
  const order = menu[key],
    crop = order.crop;
  const pick = el(
    'select',
    '',
    ...tickets.map(
      (k) =>
        new Option(
          `${places[menu[k].guest].buddy} · ${menu[k].name}${book[k] === 2 ? ' ★' : book[k] ? ' ✓' : ''}`,
          k,
        ),
    ),
  );
  pick.id = 'tea-menu';
  pick.value = key;
  pick.onchange = () => {
    draft.ticket = pick.value;
    refresh();
  };
  const base = { ticket: key, after: t?.id ?? 0 };
  const solo = act(book[key] ? 'Free replay' : 'Open counter', 'takeTicket', {
    ...base,
    team: false,
  });
  solo.id = 'tea-start';
  const team = state.linked
    ? act('Invite', 'takeTicket', { ...base, team: true, bridge: state.bridgeId }, true, 'tea-rust')
    : link('Caravan', 'crew', 'crew');
  team.id = 'tea-invite';
  const visit = link('Guestbook', 'guestbook', 'book');
  return [
    welcome(h, 'Today’s table'),
    el('label', 'tea-select', 'Order', pick),
    row(
      icon(crop),
      detail(
        `1 ${items[crop]} · ${h.bag[crop]} in bag`,
        book[key] ? 'Solo replays are free.' : 'Only spent when you serve.',
      ),
      link(crop === 'honey' ? 'Travel' : 'Garden', crop === 'honey' ? 'map' : 'garden'),
    ),
    note(
      'Read the request and make three choices. Tasting is free. Get it right on the first taste for a star biscuit.',
    ),
    line(solo, state.room ? team : visit),
    state.room
      ? line(
          visit,
          note(
            state.linked
              ? 'Two cooks, one ingredient from the inviter.'
              : 'Build a bridge to invite a cook.',
          ),
        )
      : note('Build a bridge in Play together to share a counter.'),
    note(
      'Earn a pearl for each new order, or two if you own the Tea shop. Complete a guest’s three requests to boost their favorite ingredient.',
    ),
  ];
}
export function guestbook({ h, act, draft, state }) {
  const n = stamps(h),
    has = h.hats.includes('chef');
  const names = Object.entries(pantry).map(([guest, crop]) => {
    const ids = tickets.filter((k) => menu[k].guest === guest),
      met = ids.filter((k) => h.cafe.book[k]),
      k = ids.find((k) => !h.cafe.book[k]) ?? ids.find((k) => h.cafe.book[k] !== 2) ?? ids[0];
    const visit = link(met.length === ids.length ? 'Replay' : 'Visit', 'cafe');
    visit.onclick = () => {
      draft.ticket = k;
      draft.served = state.tray?.id;
    };
    return row(
      icon(crop),
      detail(
        `${places[guest].buddy} · ${met.length} / ${ids.length}`,
        regular(h, crop)
          ? `Regular · +1 ${items[crop]} per ${crop === 'honey' ? 'gather' : 'harvest'}`
          : menu[k].name,
      ),
      visit,
    );
  });
  const fabric = Object.entries(awnings).map(([id, a]) => {
    const on = h.cafe.awning === id,
      b = act(on ? 'Up' : a.name, 'awning', { id }, !on && n >= a.need, 'tea-fabric');
    b.setAttribute('aria-label', `${a.name} awning`);
    b.textContent = '';
    b.setAttribute('aria-pressed', String(on));
    const swatch = el('i');
    swatch.style.setProperty('--fabric', `#${a.tint.toString(16).padStart(6, '0')}`);
    b.append(
      swatch,
      el('span', '', a.name),
      el('small', '', on ? 'Selected' : n < a.need ? `${a.need} orders` : 'Use'),
    );
    return b;
  });
  return [
    row(
      icon('book'),
      detail(`${n} / ${tickets.length} served`, `${stars(h)} first-taste stars`),
      link('Café', 'cafe', 'cafe'),
    ),
    row(
      icon('chef'),
      detail('Honeybell toque', has ? 'A chef hat for Puddle' : 'Serve three different orders'),
      act(
        h.hat === 'chef' ? 'Wearing' : has ? 'Wear' : 'Locked',
        'wear',
        { id: 'chef' },
        has && h.hat !== 'chef',
      ),
    ),
    el('h3', '', 'Counter stripes'),
    el('div', 'tea-cloth', ...fabric),
    note('These colors also dress the Tea shop on your deck.'),
    ...names,
    ...['honeybell', 'truffle'].map((id) =>
      row(
        icon('dyes'),
        detail(dyes[id].name, h.dyes.includes(id) ? 'Unlocked' : dyes[id].unlock),
        act(h.dye === id ? 'Worn' : 'Wear', 'dye', { id }, h.dyes.includes(id) && h.dye !== id),
      ),
    ),
    line(link('Tea shop', 'shop', 'tent'), link('Hats', 'hats', 'hats')),
  ];
}
export function cafeKey(e, body) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || !body.querySelector('[data-lens=cafe]'))
    return;
  const target =
    e.key === 'Enter' && !e.target.closest('button')
      ? '[data-act=tastePlate]'
      : /^[123]$/.test(e.key)
        ? `.tea-layer[data-empty] [data-key="${e.key}"]`
        : null;
  if (target) {
    e.preventDefault();
    body.querySelector(target)?.click();
  }
}
