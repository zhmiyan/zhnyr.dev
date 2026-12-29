import { level } from './mastery.js';
const has = (set, key) => typeof key === 'string' && Object.hasOwn(set, key);
const positive = (n) => Number.isSafeInteger(n) && n > 0;
export const ledgerOf = (p) =>
  p.ledger ?? { revision: 0, copper: 0, banks: {}, bought: [], delivered: 0 };
export const vault = (book, p) => ledgerOf(p).banks[book.market.id] ?? {};
const refuse = (error) => ({ error });
function change(stock, key, delta) {
  const result = { ...stock, [key]: (stock[key] ?? 0) + delta };
  if (!result[key]) delete result[key];
  return result;
}
// Each row stores the remaining escrow. An expired, sold-out row projects to the
// next lot until its first delivery commits. Idle time never pays a traveler.
function request(spec, row, now) {
  if (row && (!row.until || now < row.until)) return row;
  return { lot: (row?.lot ?? 0) + 1, left: spec.target, funds: spec.target * spec.price, until: 0 };
}
export function board(book, record, now) {
  return Object.fromEntries(
    Object.entries(book.market.orders).map(([key, spec]) => [key, request(spec, record[key], now)]),
  );
}
// Work on copies; the server publishes neither side until the write succeeds.
export function exchange(book, p, record, { mode, key, n, revision, lot }, now) {
  const m = book.market,
    old = ledgerOf(p);
  if (revision !== old.revision || !positive(revision + 1))
    return refuse('Your balance changed. Check the new quantities.');
  if (!positive(n)) return refuse('Choose a whole quantity.');
  const ledger = { ...old, revision: revision + 1 };
  const next = { ...p, ledger };
  if (mode === 'buy') {
    if (!has(m.shop, key) || n !== 1) return refuse('Choose one listing.');
    const { slot, cost } = m.shop[key];
    if (old.bought.includes(key)) return refuse('You already own this.');
    if (old.copper < cost) return refuse('Not enough copper.');
    const group = book.threads.gear[slot] ?? book.threads.fields[slot];
    ledger.bought = [...old.bought, key];
    ledger.copper -= cost;
    ledger.receipt = `Bought ${group.options[key].label} · −${cost} copper. Equip in Wardrobe.`;
    return { player: next };
  }
  if (!has(book.items, key)) return refuse('Unknown goods.');
  const item = book.items[key],
    bank = vault(book, p),
    have = p.bag[key] ?? 0,
    held = bank[key] ?? 0;
  if (mode === 'withdraw' || mode === 'deposit') {
    const out = mode === 'withdraw',
      signed = out ? n : -n;
    if (have + signed < 0 || held - signed < 0) return refuse('Check the available quantity.');
    if (have + signed > item.limit || held - signed > m.capacity)
      return refuse('Not enough stack space.');
    next.bag = change(p.bag, key, signed);
    ledger.banks = { ...old.banks, [m.id]: change(bank, key, -signed) };
    ledger.receipt = `${out ? 'Withdrew' : 'Banked'} ${n} × ${item.name}`;
    return { player: next };
  }
  if (mode === 'deliver' && has(m.orders, key)) {
    const spec = m.orders[key],
      ticket = request(spec, record[key], now);
    if (ticket.lot !== lot || ticket.left < n)
      return refuse('That order changed. Check the board.');
    if (have < n) return refuse('Bring the goods in your satchel.');
    const pay = n * spec.price,
      gain = n * spec.xp;
    if (pay > ticket.funds || !positive(pay) || !positive(gain) || !positive(old.copper + pay))
      return refuse('Cannot settle this order.');
    next.bag = change(p.bag, key, -n);
    next.xp = { ...p.xp, commerce: (p.xp.commerce ?? 0) + gain };
    ledger.copper += pay;
    ledger.delivered += n;
    ledger.receipt = `${n} × ${item.name} · +${pay} copper · +${gain} Commerce XP`;
    const skill = book.skills.commerce;
    const previous = level(skill, p.xp.commerce).level,
      current = level(skill, next.xp.commerce).level;
    if (current > previous) {
      const rewards = Object.values(book.threads.fields)
        .flatMap((field) => Object.values(field.options))
        .filter(
          (o) =>
            o.requires?.skill === 'commerce' &&
            previous < o.requires.level &&
            o.requires.level <= current,
        );
      for (const o of rewards) ledger.receipt += ` · ${o.label} unlocked`;
    }
    const left = ticket.left - n;
    return {
      player: next,
      record: {
        ...record,
        [key]: { lot, left, funds: ticket.funds - pay, until: left ? 0 : now + m.turnaround },
      },
    };
  }
  return refuse('Unknown market action.');
}
export function validateMarket(book) {
  const m = book.market;
  const check = (ok, id) => {
    if (!ok) throw Error('Invalid market entry: ' + id);
  };
  check(
    /^[a-z][a-z0-9-]*$/.test(m.id) &&
      !(m.id in Object.prototype) &&
      positive(m.capacity) &&
      positive(m.turnaround) &&
      m.turnaround <= 86400000 &&
      book.skills.commerce,
    'town',
  );
  check(
    book.stations.some(
      (s) => s.id === m.station && s.kind === 'market' && s.actions.includes('market'),
    ),
    'station',
  );
  check(Object.keys(m.orders).length, 'board');
  for (const [key, o] of Object.entries(m.orders)) {
    check(
      has(book.items, key) &&
        positive(o.price) &&
        positive(o.target) &&
        positive(o.xp) &&
        positive(o.price * o.target) &&
        positive(o.xp * o.target) &&
        o.note,
      key,
    );
  }
  for (const [key, p] of Object.entries(m.shop)) {
    const group = book.threads.gear[p.slot] ?? book.threads.fields[p.slot];
    check(positive(p.cost) && p.note && group?.options?.[key]?.requires?.purchase === key, key);
  }
  return book;
}
