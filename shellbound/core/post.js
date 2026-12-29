import { bonus } from './camp.js';
import { routes, hats, wishes, express } from '../content/post.js';
import { check, lookup, spend } from './rules.js';
export const post = {
  dispatch(h, { day }) {
    check(h.built.includes('postbox'), 'Build a Gull postbox first.');
    check(day === h.day && h.orderDay !== day, 'Take another trip for fresh mail.');
    const task = express(day);
    spend(h, task.cost);
    const n = 1 + bonus(h, 'cove') + Number(h.built.includes('light'));
    h.orderDay = day;
    h.orders++;
    h.bag.pearl += n;
    return `${task.name} delivered! +${n} pearl${n === 1 ? '' : 's'}.`;
  },
  deliver(h, { id }) {
    const route = lookup(routes, id);
    check(h.place === id, 'Travel to this address first.');
    check(!h.stamps.includes(id), 'Already stamped.');
    spend(h, route.cost);
    h.stamps.push(id);
    const n = 2 + bonus(h, 'cove');
    h.bag.pearl += n;
    return `Postmarked! +${n} pearls.`;
  },
  wear(h, { id }) {
    const hat = lookup(hats, id);
    check(h.hat !== id, 'Already wearing it.');
    if (!h.hats.includes(id)) {
      check(!hat.unlock, hat.unlock);
      check(h.stamps.length >= hat.stamps, 'Collect more postmarks first.');
      spend(h, { pearl: hat.price });
      h.hats.push(id);
    }
    h.hat = id;
    return id === 'none' ? 'Hat packed away.' : `Puddle put on the ${hat.name}!`;
  },
};

export const letters = {
  postcard(state, seat, { id, wish, bridge }) {
    const recipient = state.homes[1 - seat];
    check(recipient && state.linked && bridge === state.bridgeId, 'Check your bridge first.');
    lookup(routes, id);
    lookup(wishes, wish);
    check(state.homes[seat].stamps.includes(id), 'Earn that postmark first.');
    check(
      !recipient.inbox.some((c) => c.id === id),
      'Your neighbor already has a card from there.',
    );
    recipient.inbox.push({ id, wish });
    recipient.bag.pearl++;
    return 'Postcard delivered with a pearl inside!';
  },
};
