import { menu, layers, tickets } from '../content/cafe.js';
import { items, places } from '../content/world.js';
import { el, button, link, line, icon } from './ui.js';
const symbols = {
  stack: 'bun',
  tart: 'pie',
  scoop: 'soup',
  gold: 'honey',
  pink: 'berry',
  dark: 'biscuit',
  star: 'Star',
  leaf: 'Leaf',
  bloom: 'meadow',
};
function choices(act, t, token) {
  return layers.map(({ name, choices }, slot) => {
    const v = t.plate[slot],
      status = t.marks ? (t.marks[slot] ? 'hit' : 'miss') : 'open';
    const label = el('span', 'tea-slot', name);
    if (t.marks) label.append(icon(status === 'hit' ? 'check' : 'close'));
    else if (t.team && v) label.append(el('small', '', t.mine[slot] ? 'You' : 'Pal'));
    const bar = el('div', 'tea-layer', label);
    bar.dataset.mark = status;
    if (!v) bar.dataset.empty = 'yes';
    for (const [j, [id, text]] of Object.entries(choices).entries()) {
      const selected = v === id;
      const b = act(text, 'setLayer', { ...token, slot, choice: id }, !selected, 'tea-choice');
      b.dataset.pick = id;
      b.dataset.key = j + 1;
      b.setAttribute('aria-pressed', String(selected));
      b.prepend(icon(symbols[id]));
      bar.append(b);
    }
    return bar;
  });
}
function action(ctx, t, token, o) {
  const { act, h, now } = ctx;
  if (t.marks?.every(Boolean)) {
    if (!t.host) return act('Host serves', 'servePlate', token, false);
    if (t.due && !h.bag[o.crop]) {
      const slot = h.beds.findIndex((b) => b?.id === o.crop && b.ready <= now);
      if (slot !== -1) return act(`Pick ${items[o.crop]}`, 'harvest', { slot });
      const honey = o.crop === 'honey';
      if (honey && h.place === 'grove') return link('Gather honey', 'trail', 'honey');
      return link(honey ? 'To Honeywood' : 'Grow ' + items[o.crop], honey ? 'map' : 'garden');
    }
    return act(t.due ? `Serve · 1 ${items[o.crop]}` : 'Serve free', 'servePlate', token);
  }
  const both = !t.team || (t.mine.includes(true) && t.mine.includes(false));
  return act('Taste', 'tastePlate', token, both && t.plate.every(Boolean) && !t.marks);
}
function request(t, o) {
  if (t.marks?.every(Boolean))
    return t.host
      ? `Just right! ${t.due ? `Serve with 1 ${items[o.crop]}.` : 'No ingredients needed.'}`
      : 'Perfect! Your neighbor can serve now.';
  if (t.marks) return 'Keep the checks. Change the crosses.';
  if (t.team && (!t.mine.some(Boolean) || !t.mine.includes(false)))
    return 'Each cook must choose a layer.';
  if (t.team) return 'You’re cooking together.';
  return 'Taste for free · 1 / 2 / 3 picks the next layer';
}
function receipt({ h, draft, refresh }, t, o) {
  const { pearl, biscuit, gifts, firstTry } = t.prize;
  const next = button(
    'Menu',
    () => {
      draft.served = t.id;
      draft.ticket = tickets.find((k) => !h.cafe.book[k]) ?? t.ticket;
      refresh();
    },
    'green',
    'cafe',
  );
  next.id = 'tea-next';
  const earned = [
    pearl ? `+${pearl} pearl${pearl > 1 ? 's' : ''}` : null,
    biscuit ? '+1 star biscuit' : null,
    ...gifts,
  ].filter(Boolean);
  const result = el(
    'div',
    'tea-controls tea-receipt',
    el('strong', '', icon(firstTry ? 'Star' : 'heart'), firstTry ? 'First taste!' : 'Order up!'),
    el('p', 'tea-pay', earned.join(' · ') || 'Already in the guestbook'),
    line(link('Guestbook', 'guestbook', 'book'), next),
  );
  result.dataset.receipt = t.ticket;
  result.setAttribute('role', 'status');
  return result;
}
function panel(ctx, t, o) {
  const { act, draft, refresh, send } = ctx,
    token = { id: t.id, turn: t.turn };
  const key = `${t.id}:${t.turn}`,
    confirm = draft.clearCafe === key;
  const cancel = button(
    confirm ? 'Leave?' : 'Back',
    () => {
      if (!confirm && t.plate.some(Boolean)) {
        draft.clearCafe = key;
        refresh();
        return;
      }
      draft.ticket = t.ticket;
      send({ type: 'closeCafe', ...token });
    },
    confirm ? 'tea-rust' : '',
  );
  const cue = el(
    'div',
    'tea-cue',
    confirm
      ? t.team
        ? 'Leave your neighbor to finish solo?'
        : 'Clear this tray? Tap Leave again.'
      : request(t, o),
  );
  cue.setAttribute('role', 'status');
  cue.dataset.feedback = cue.textContent;
  return el(
    'div',
    'tea-controls',
    ...choices(act, t, token),
    cue,
    line(cancel, action(ctx, t, token, o)),
  );
}
export function counter(ctx, t) {
  const o = menu[t.ticket],
    buddy = places[o.guest].buddy;
  const lens = el('div', 'tea-lens');
  lens.dataset.lens = 'cafe';
  lens.dataset.ticket = t.ticket;
  lens.dataset.team = t.team ? 'yes' : 'no';
  lens.tray = t;
  const flat = el(
    'div',
    'tea-flat',
    ...t.plate.map((v) => el('span', '', v ? icon(symbols[v]) : '?')),
  );
  lens.append(flat);
  const ticket = el(
    'div',
    'tea-ticket',
    el('strong', '', icon(t.team ? 'crew' : 'cafe'), `${buddy} · ${o.name}`),
    el('p', '', t.prize ? o.reply : o.ask),
  );
  return [el('div', 'tea-house', ticket, lens, t.prize ? receipt(ctx, t, o) : panel(ctx, t, o))];
}
