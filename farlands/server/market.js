import { board, exchange } from '../core/market.js';
import { reachable } from '../world/village.js';

// One authority owns the room. A board only changes at a hand-in or when a
// closed order reopens. Don't read SQLite or allocate a board on every frame.
export function counter(book, store) {
  const { station, id } = book.market,
    site = book.stations.find((s) => s.id === station);
  let branch = store.market?.(id) ?? { version: 0, record: {} };
  let published,
    expires = 0;
  function orders(now) {
    if (!published || now >= expires) {
      published = board(book, branch.record, now);
      expires = Infinity;
      for (const row of Object.values(published))
        if (row.until) expires = Math.min(expires, row.until);
    }
    return published;
  }
  const error = (message) => ({ type: 'error', message });
  function trade(a, command, now) {
    if (a.job) return error('Finish or stop your activity first.');
    if (command.id !== station || !reachable(a.player.pos, site, book.buildings))
      return error('Move closer to Nell’s Exchange.');
    const result = exchange(book, a.player, branch.record, command, now);
    if (result.error) return error(result.error);
    if (!store.settle(a.id, result.player, id, branch.version, result.record)) {
      branch = store.market(id);
      published = null;
      return error('The ledger changed. Check the board.');
    }
    if (result.record) {
      branch = { version: branch.version + 1, record: result.record };
      published = null;
    }
    a.player = result.player;
    return { type: 'notice', message: a.player.ledger.receipt };
  }
  return { orders, trade };
}
