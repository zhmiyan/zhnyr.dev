import { ledgerOf, vault } from '../core/market.js';
import { level } from '../core/mastery.js';
import { reachable } from '../world/village.js';
import { byItem } from '../core/quarry.js';
import { errand } from './errands.js';

const $ = (id) => document.getElementById(id);
function text(id, value) {
  if ($(id).textContent !== String(value)) $(id).textContent = value;
}
function node(tag, str) {
  const el = document.createElement(tag);
  if (str !== undefined) el.textContent = str;
  return el;
}
function disable(id, off) {
  const b = $(id);
  if (off && b === document.activeElement) $('bill').focus({ preventScroll: true });
  b.disabled = off;
}

// A remote ledger is a preview. Every actual transaction goes through the
// same proximity, quantity, lot and wallet checks on the room server.
export function marketUI(book, send, open, hearth, announce, sites, fruit) {
  const { market, items, threads } = book;
  const stall = book.stations.find((s) => s.id === market.station);
  const catalog = {
    orders: Object.keys(market.orders),
    bank: Object.keys(items),
    shop: Object.keys(market.shop),
  };
  const product = (key) => {
    const slot = market.shop[key].slot;
    return threads.gear[slot] ?? threads.fields[slot];
  };
  const name = (key) => (tab === 'shop' ? product(key).options[key].label : items[key].name);
  const active = () => $('bag').open && !$('exchange').hidden;
  let state,
    tab,
    key,
    mode,
    tracked,
    route,
    signature,
    pending,
    quantity = 1,
    maximum = 0;
  let note = '';
  const onSite = () => reachable(state.me.pos, stall, book.buildings);
  const ready = () => onSite() && !state.activity;
  function updateRoute() {
    route = tracked ? errand(book, state.me, tracked, sites, state.delays, state.now) : null;
    $('following').hidden = !route;
    $('targets').hidden = $('task').hidden = !!route;
    if (route) {
      const lot = state.orders[tracked];
      const step =
        !lot.left && route.step === 'Deliver' ? `New lot in ${seconds(lot)}s` : route.step;
      text('following', `${items[tracked].name}\n${step}`);
    }
  }
  function clear() {
    tracked = undefined;
    updateRoute();
  }
  function choose(id) {
    key = id;
    quantity = 1;
    mode =
      tab === 'shop'
        ? 'buy'
        : tab === 'orders'
          ? 'deliver'
          : !state.me.bag[key] && vault(book, state.me)[key]
            ? 'withdraw'
            : 'deposit';
    $('paper').scrollTop = 0;
    note = '';
    paint();
  }
  function switchTab(id, preferred) {
    tab = id;
    const stock = $('stock');
    const bank = vault(book, state.me);
    for (const btn of $('departments').children)
      btn.setAttribute('aria-pressed', String(btn.dataset.market === tab));
    const keys = catalog[id];
    const first = keys.includes(preferred)
      ? preferred
      : (keys.find((k) =>
          tab === 'bank'
            ? state.me.bag[k] || bank[k]
            : tab === 'orders' && state.me.bag[k] && state.orders[k].left,
        ) ?? keys[0]);
    stock.replaceChildren(
      ...keys.map((k) => {
        const btn = node('button'),
          label = node('span', name(k));
        btn.dataset.stock = k;
        if (tab !== 'shop') btn.append(fruit(items[k], true, book.garden.seeds[k]));
        label.append(node('small'));
        btn.append(label, node('b'));
        btn.onclick = () => choose(k);
        return btn;
      }),
    );
    choose(first);
    const selected = stock.querySelector('[aria-pressed=true]');
    // Rows are already relative to the scroll pane. Keep the selection entirely
    // visible, with as many complete rows above it as will fit on a phone.
    let top = selected;
    const bottom = selected.offsetTop + selected.offsetHeight;
    while (
      top.previousElementSibling &&
      bottom - top.previousElementSibling.offsetTop <= stock.clientHeight
    )
      top = top.previousElementSibling;
    stock.scrollTop = top.offsetTop;
  }
  function show() {
    open('exchange');
    text('heading', stall.name);
    switchTab(route?.withdraw ? 'bank' : 'orders', route?.withdraw ?? tracked);
    $('close').focus({ preventScroll: true });
  }
  function seconds(row) {
    return Math.max(1, Math.ceil((row.until - state.now) / 1000));
  }
  function paint() {
    const { me, orders } = state,
      ledger = ledgerOf(me),
      bank = vault(book, me),
      money = ledger.copper;
    const skill = level(book.skills.commerce, me.xp.commerce);
    text('wallet', `${money} copper`);
    text(
      'rank',
      `Commerce ${skill.level} · ${skill.max ? 'Mastered' : `${skill.points}/${skill.need} XP`}`,
    );
    const buying = tab === 'shop',
      selling = tab === 'orders',
      at = onSite();
    for (const row of $('stock').children) {
      const k = row.dataset.stock;
      const pressed = k === key;
      row.setAttribute('aria-pressed', String(pressed));
      const small = row.querySelector('small'),
        badge = row.lastElementChild;
      const sub = buying
        ? product(k).label
        : selling
          ? `${market.orders[k].price} copper each`
          : `Satchel ${me.bag[k] ?? 0}`;
      const count = buying
        ? ledger.bought.includes(k)
          ? 'Owned'
          : `${market.shop[k].cost} c`
        : selling
          ? orders[k].left
            ? `${orders[k].left} left`
            : `${seconds(orders[k])}s`
          : `Bank ${bank[k] ?? 0}`;
      if (small.textContent !== sub) small.textContent = sub;
      if (badge.textContent !== count) badge.textContent = count;
    }
    const have = me.bag[key] ?? 0,
      held = bank[key] ?? 0;
    const rows = [];
    function line(left, right) {
      const div = node('div');
      div.append(node('span', left), node('b', right));
      rows.push(div);
    }
    text('good', name(key));
    let label, disabled, source;
    if (selling) {
      const spec = market.orders[key],
        r = orders[key];
      const recipe = Object.values(book.recipes).find((c) => c.output === key);
      const mineral = byItem(book, key),
        plant = book.garden.seeds[key],
        catchInfo = book.fishing.species[key];
      text(
        'stationery',
        `${mineral ? 'Gem counter' : plant ? 'Farm stand' : catchInfo ? 'Fishmonger' : 'Vale bakery'}  /  Lot ${r.lot}`,
      );
      text('pitch', spec.note);
      line(
        'Shared order',
        r.left ? `${r.left} of ${spec.target} still needed` : `New lot in ${seconds(r)}s`,
      );
      line('Order funds', `${r.funds} copper`);
      line('Satchel  /  Bank', `${have}  /  ${held}`);
      maximum = Math.min(have, r.left);
      const locked =
        recipe && level(book.skills[recipe.skill], me.xp[recipe.skill]).level < recipe.level;
      if (mineral) {
        const [id, s] = mineral,
          site = book.stations.find((p) => p.id === id);
        source =
          key === s.rough
            ? `Starfall · ${site.name} · Mining ${s.level}`
            : `Facet House · ${s.cost} × ${items[s.rough].name} · Refining ${s.tier}`;
      } else
        source = recipe
          ? `${recipe.stations.includes('fire') ? 'Fire or stove' : 'Stove'} · ${Object.entries(
              recipe.needs,
            )
              .map(([id, n]) => `${n > 1 ? n + ' × ' : ''}${items[id].name}`)
              .join(
                ' + ',
              )}${locked ? ` · Requires ${book.skills[recipe.skill].label} ${recipe.level}` : ''}`
          : plant
            ? `Honeyfield · Farming ${plant.level} · ${plant.ms / 1000}s · ${plant.yield} per harvest`
            : catchInfo
              ? `${book.stations.find((s) => s.id === catchInfo.pier).name} · ${catchInfo.fly} · Fishing ${catchInfo.level}`
              : 'Pick in the vale or withdraw from your bank.';
      disabled = maximum < 1;
      quantity = Math.min(quantity, maximum || 1);
      line(`${quantity} × ${spec.price} copper`, `+${quantity * spec.xp} Commerce XP`);
      label = !r.left
        ? 'Order filled'
        : !have
          ? held
            ? 'Withdraw first'
            : 'None in satchel'
          : `Deliver · +${spec.price * quantity} copper`;
      if (locked && !held && !have) text('track-order', 'Cooking ' + recipe.level + ' needed');
      else text('track-order', tracked === key ? 'Stop tracking' : 'Track order');
      disable('track-order', locked && !held && !have);
    } else if (buying) {
      const listing = market.shop[key],
        owned = ledger.bought.includes(key);
      text('stationery', `Permanent  /  ${product(key).label}`);
      text('pitch', listing.note);
      line('Price', `${listing.cost} copper`);
      if (!owned)
        line(
          money < listing.cost ? 'Short by' : 'After purchase',
          `${Math.abs(money - listing.cost)} copper`,
        );
      source = owned
        ? 'Yours to keep. Change it in the wardrobe.'
        : `Wear from ${threads.gear[listing.slot] ? 'Gear' : 'Outfit'} after purchase. Your current look stays on.`;
      maximum = quantity = 1;
      disabled = owned || money < listing.cost;
      label = owned ? 'Owned' : `Buy · ${listing.cost} copper`;
    } else {
      const out = mode === 'withdraw',
        cap = items[key].limit;
      maximum = out ? Math.min(held, cap - have) : Math.min(have, market.capacity - held);
      quantity = Math.min(quantity, maximum || 1);
      const delta = (out ? 1 : -1) * Math.min(quantity, maximum);
      text('stationery', 'Private bank  /  Windmill Vale');
      text('pitch', 'Only you can use this stock. Cook, eat and deliver from your satchel.');
      line('Satchel', `${have} → ${have + delta} / ${cap}`);
      line('Bank', `${held} → ${held - delta} / ${market.capacity}`);
      disabled = !maximum;
      source = maximum
        ? 'No fee. Your discoveries and XP stay with you.'
        : (out ? held : have)
          ? 'Destination stack full.'
          : out
            ? 'Your bank has none.'
            : 'Your satchel has none.';
      text('swap-label', out ? 'Deposit instead' : 'Withdraw instead');
      $('reverse').setAttribute('aria-label', $('swap-label').textContent);
      $('reverse').title = $('swap-label').textContent;
      label = `${out ? 'Withdraw' : 'Deposit'} × ${quantity}`;
    }
    $('figures').replaceChildren(...rows);
    text('source', source);
    $('adjust').hidden = buying || !at;
    $('reverse').hidden = tab !== 'bank';
    text('units', quantity);
    disable('less', quantity <= 1);
    disable('more', quantity >= maximum);
    disable('all-units', quantity >= maximum);
    $('go-stall').hidden = at;
    $('trade').hidden = !at;
    $('track-order').hidden = !selling;
    $('open-wardrobe').hidden = !buying || !ledger.bought.includes(key);
    text('trade', pending ? 'Working…' : !at ? 'At counter only' : state.activity ? 'Busy' : label);
    $('trade').setAttribute('aria-busy', String(!!pending));
    disable('trade', !!pending || disabled || !ready());
    text(
      'receipt',
      note ||
        (!at
          ? 'Preview only · Visit the striped stall to trade.'
          : ledger.receipt || 'Nell: “Deliver any part of an open order. I pay on the spot.”'),
    );
  }
  $('less').onclick = () => {
    if (quantity > 1) quantity--;
    paint();
  };
  $('more').onclick = () => {
    if (quantity < maximum) quantity++;
    paint();
  };
  $('all-units').onclick = () => {
    quantity = maximum || 1;
    paint();
  };
  $('reverse').onclick = () => {
    mode = mode === 'deposit' ? 'withdraw' : 'deposit';
    quantity = 1;
    note = '';
    paint();
  };
  $('trade').onclick = () => {
    if (!ready() || pending) return;
    send({
      type: 'trade',
      id: stall.id,
      mode,
      key,
      n: quantity,
      revision: ledgerOf(state.me).revision,
      lot: mode === 'deliver' ? state.orders[key].lot : undefined,
    });
  };
  $('track-order').onclick = () => {
    hearth.clearPin();
    tracked = tracked === key ? undefined : key;
    updateRoute();
    $('bag').close();
    announce(tracked ? `${items[key].name} · ${route.step}` : 'Order unpinned');
  };
  $('go-stall').onclick = () => hearth.go(stall.id);
  $('open-wardrobe').onclick = () => {
    open('studio');
    $('tabs')
      .querySelector(threads.gear[market.shop[key].slot] ? '[data-tab=gear]' : '[data-tab=outfit]')
      .click();
  };
  $('market-link').onclick = show;
  for (const btn of $('departments').children)
    btn.onclick = () => switchTab(btn.dataset.market, key);
  function sync(packet) {
    state = packet;
    const ledger = ledgerOf(state.me);
    text('purse', `${ledger.copper} copper`);
    if (tracked) updateRoute();
    if (!active()) return;
    const sig = JSON.stringify([
      state.me.bag,
      ledger.revision,
      state.orders,
      onSite(),
      !!state.activity,
      Object.values(state.orders).map((r) => (r.until ? seconds(r) : 0)),
    ]);
    if (signature !== sig) {
      signature = sig;
      paint();
    }
  }
  function waiting(cmd) {
    pending = cmd;
    if (active()) paint();
  }
  function receipt(m, request) {
    if (request?.type !== 'trade') return;
    if (m.type === 'notice' && request.mode === 'deliver' && tracked === request.key) clear();
    if (active()) {
      note = m.message;
      quantity = 1;
      paint();
    } else announce(m.message);
  }
  return { show, clear, sync, receipt, waiting, route: () => route, tracked: () => tracked };
}
