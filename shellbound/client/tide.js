import { bonus } from '../core/camp.js';
import { routes, express, hats, wishes } from '../content/post.js';
import { items, places } from '../content/world.js';
import { freeTrip } from '../core/home.js';
import { el, icon, link, detail, note, row, line, button } from './ui.js';
import shore from './tidepost.webp';
const ports = Object.keys(routes);
const entries = Object.entries;
const back = () => link('Tidepost', 'tide', 'tide');
const checkCost = (h, cost) => entries(cost).every(([key, n]) => h.bag[key] >= n);
const bill = (h, cost) =>
  entries(cost)
    .map(([k, n]) => `${items[k]} ${h.bag[k]}/${n}`)
    .join(' · ');
function heading(h) {
  return line(
    icon('stamp'),
    detail(
      `${h.stamps.length} / ${ports.length} postmarks`,
      `${h.hunts} treasure finds · ${h.orders} express orders`,
    ),
    el('strong', 'pearl-count', icon('pearl'), h.bag.pearl),
  );
}
function goCove(h, act) {
  if (h.place === 'cove')
    return link(
      h.friends.includes('cove')
        ? 'Explore the beach'
        : h.bag.conch
          ? 'Befriend Button'
          : 'Gather a conch',
      'trail',
      'conch',
    );
  const free = freeTrip(h, 'cove');
  if (!h.bag.corn && !free) return link('Plant sweetcorn', 'garden', 'corn');
  return act(free ? 'Free ride to Saltbell Cove' : 'Feed sweetcorn → Saltbell Cove', 'travel', {
    id: 'cove',
  });
}
export function tide({ h, state, act }) {
  const art = el('img', 'tide-art');
  art.src = shore;
  art.alt = 'Puddle in a sailor cap receives a tiny letter from Button the hermit crab.';
  const visited = h.visited.includes('cove');
  const flight = state.sandbar && !state.sandbar.end;
  const lead =
    flight || visited
      ? link(flight ? 'Return to the dig' : 'Hunt for treasure', 'sandbar', 'sandbar')
      : goCove(h, act);
  lead.classList.add('tide-action');
  return [
    art,
    heading(h),
    !visited && !flight
      ? note(
          '“My mail boat’s missing its bell!” Grow sweetcorn and feed an ear to Puddle to reach Button at Saltbell Cove.',
        )
      : null,
    lead,
    line(link('Deliveries', 'post', 'stamp'), link('Hats', 'hats', 'crown')),
    line(link('Fish guide', 'shoals', 'fish'), link(`Mail · ${h.inbox.length}`, 'mail', 'tide')),
    visited ? goCove(h, act) : null,
    line(link('Kitchen', 'kitchen', 'kitchen'), link('Build', 'shop', 'shop')),
  ].filter(Boolean);
}
function stampButton(id, selected, h, draft, refresh) {
  const earned = h.stamps.includes(id);
  const b = button(
    '',
    () => {
      draft.port = id;
      refresh();
    },
    'post-stamp',
  );
  b.dataset.port = id;
  b.setAttribute('aria-pressed', String(selected === id));
  b.setAttribute('aria-label', `${places[id].name}${earned ? ' · delivered' : ''}`);
  b.append(icon(id), el('small', '', places[id].buddy));
  if (earned) b.append(icon('check'));
  return b;
}
function expressPanel(h, act) {
  if (!h.built.includes('postbox'))
    return row(
      icon('postbox'),
      detail('Express post', 'Build a Gull postbox to get an order every travel day.'),
      link('Build', 'shop'),
    );
  if (h.orderDay === h.day)
    return note('Today’s express parcel is on its way. Travel for a fresh order.');
  const parcel = express(h.day);
  const n = 1 + bonus(h, 'cove') + Number(h.built.includes('light'));
  return row(
    icon('postbox'),
    detail(`${parcel.name} · +${n} pearl${n === 1 ? '' : 's'}`, bill(h, parcel.cost)),
    act('Ship', 'dispatch', { day: h.day }, checkCost(h, parcel.cost)),
  );
}
export function post({ h, draft, act, refresh }) {
  const id = ports.includes(draft.port) ? draft.port : h.place;
  const route = routes[id],
    place = places[id],
    done = h.stamps.includes(id),
    can = checkCost(h, route.cost),
    here = id === h.place;
  const letter = el(
    'article',
    'tide-letter',
    line(icon(id), detail(route.name, `${place.buddy} · ${place.name}`)),
    el('p', '', done ? route.reply : route.ask),
  );
  if (done) {
    letter.dataset.sealed = id;
    letter.append(el('strong', 'postmarked', icon('check'), 'Delivered'));
  } else
    letter.append(
      el('strong', '', bill(h, route.cost)),
      here
        ? act(`Deliver · +${2 + bonus(h, 'cove')} pearls`, 'deliver', { id }, can)
        : link('Travel to this stop', 'map', 'map'),
    );
  return [
    heading(h),
    el('div', 'post-stamps', ...ports.map((k) => stampButton(k, id, h, draft, refresh))),
    letter,
    done
      ? line(link('Send a copy', 'mail', 'tide'), link('Hats', 'hats', 'crown'))
      : line(link('Gather', 'trail', 'trail'), link('Supplies', 'bag', 'bag')),
    el('h3', '', 'Express · Day ' + h.day),
    expressPanel(h, act),
    back(),
  ];
}
export function wardrobe({ h, act }) {
  return [
    heading(h),
    note('Puddle wears one hat at a time. Pay once, then change hats whenever you like.'),
    ...entries(hats).map(([id, hat]) => {
      const owned = h.hats.includes(id),
        wearing = h.hat === id,
        earned = !hat.unlock && h.stamps.length >= hat.stamps;
      return row(
        icon(hat.icon),
        detail(
          hat.name,
          owned
            ? 'Yours'
            : (hat.unlock ??
                `${hat.price} pearls · ${hat.stamps} postmark${hat.stamps === 1 ? '' : 's'}`),
        ),
        act(
          wearing ? 'Wearing' : owned ? 'Wear' : hat.unlock ? 'Locked' : 'Buy & wear',
          'wear',
          { id },
          !wearing && (owned || (earned && h.bag.pearl >= hat.price)),
        ),
      );
    }),
    line(link('Deliveries', 'post', 'stamp'), back()),
  ];
}
export function mail({ h, state: s, draft, refresh, act }) {
  const out = [
    note(
      'A neighbor can keep one postcard from each port. Your first card from a port comes with a pearl.',
    ),
  ];
  if (s.linked && h.stamps.length) {
    const id = h.stamps.includes(draft.from) ? draft.from : h.stamps.at(-1);
    const port = el('select', 'post-select', ...h.stamps.map((k) => new Option(places[k].name, k)));
    port.value = id;
    port.setAttribute('aria-label', 'Postmark');
    port.onchange = () => {
      draft.from = port.value;
      refresh();
    };
    const choice = el(
      'select',
      'post-select',
      ...entries(wishes).map(([k, v]) => new Option(v, k)),
    );
    choice.setAttribute('aria-label', 'Wish');
    choice.value = draft.wish || 'here';
    choice.onchange = () => {
      draft.wish = choice.value;
      refresh();
    };
    out.push(
      el(
        'article',
        'tide-letter',
        line(icon('tide'), el('strong', '', 'To my neighbor')),
        port,
        choice,
        el('p', '', wishes[choice.value]),
        act('Send postcard', 'postcard', { id, wish: choice.value, bridge: s.bridgeId }),
      ),
    );
  } else if (!h.stamps.length) out.push(link('Earn a postmark', 'post', 'stamp'));
  else
    out.push(
      s.room
        ? link('Build a bridge to send a card', 'crew', 'crew')
        : note(
            'Use Play together to exchange cards with another traveler. Your online journal is separate.',
          ),
    );
  out.push(el('h3', '', 'Received · ' + h.inbox.length));
  if (!h.inbox.length) out.push(note('Nothing in your letterbox yet.'));
  for (const c of h.inbox.slice().reverse())
    out.push(
      el(
        'article',
        'tide-letter',
        line(icon(c.id), el('strong', '', places[c.id].name)),
        el('p', '', wishes[c.wish]),
      ),
    );
  out.push(back());
  return out;
}
