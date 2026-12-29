import { usable, refused, inside, room } from '../world/cottage.js';
import { ledgerOf } from '../core/market.js';
import { blank, plan } from '../core/workshop.js';
import { atPlot, solids, fit, fixtures } from '../world/street.js';
const error = (message) => ({ type: 'error', message });
export function deeds(book, store, players, map) {
  const lots = book.workshop.lots,
    helpers = new Map();
  function leave(a) {
    for (const [id, helper] of helpers)
      if (helper === a || rows[id]?.owner === a.id) helpers.delete(id);
  }
  function station(a, id) {
    if (typeof id !== 'string' || !id.startsWith('work:')) return;
    const lot = lots.find((l) => l.id === id.split(':')[1]);
    if (!atPlot(a.player.pos, lot)) return;
    const row = rows[lot.id];
    if (!row) return;
    return fixtures(book, lot, row).find(
      (s) => s.id === id && usable(lot, row, a.player.pos, s, a.id),
    );
  }
  let rows = store.plots?.() ?? {};
  map.applyPlots(rows);
  function view(a) {
    return Object.fromEntries(
      lots.map((l) => {
        const r = rows[l.id] ?? blank();
        const close = Math.hypot(a.player.pos.x - l.x, a.player.pos.z - l.z) < 56;
        return [
          l.id,
          {
            rev: r.rev,
            name: r.name,
            cottage: r.cottage,
            key: r.spare?.id === a.id,
            holder: r.owner === a.id ? r.spare?.label : undefined,
            open: r.open,
            mine: r.owner === a.id,
            helper: helpers.get(l.id) === a,
            decorator: r.owner === a.id ? helpers.get(l.id)?.number : undefined,
            tiles: close ? r.tiles : undefined,
          },
        ];
      }),
    );
  }
  function act(a, cmd) {
    const { op, id } = cmd,
      l = lots.find((l) => l.id === id);
    if (!atPlot(a.player.pos, l)) return error('Walk closer to the plot.');
    const row = rows[id] ?? blank();
    if (a.job || [...players.values()].some((other) => other.job?.site.lot === id))
      return error('Finish working here before building.');
    if (row.rev !== cmd.rev || ledgerOf(a.player).revision !== cmd.revision)
      return error('The plan changed. Check again.');
    if (op === 'claim') {
      if (row.owner || Object.values(rows).some((r) => r.owner === a.id))
        return error('One workshop per traveler. Pack yours before moving.');
    } else if (op === 'helper' && row.owner === a.id) {
      if (cmd.guest === 0) helpers.delete(id);
      else {
        const guest = [...players.values()].find((p) => p.number === cmd.guest && p !== a);
        if (!guest || !atPlot(guest.player.pos, l)) return error('Choose a visitor at this plot.');
        helpers.set(id, guest);
      }
      return {
        type: 'notice',
        message: cmd.guest
          ? 'Decorator may turn and paint pieces until disconnect.'
          : 'Decorator pass revoked.',
      };
    } else if (row.owner !== a.id && !(op === 'style' && helpers.get(id) === a))
      return error('Only the deed holder may do that.');
    let keyholder;
    if (op === 'spare' && cmd.guest !== 0) {
      keyholder = [...players.values()].find((p) => p.number === cmd.guest && p !== a);
      if (!keyholder || !atPlot(keyholder.player.pos, l))
        return error('Choose a visitor at your cottage.');
    }
    const result = plan(book, a.player, row, cmd);
    if (result.error) return error(result.error);
    const next = {
      ...result.plot,
      owner: op === 'claim' ? a.id : op === 'release' ? null : row.owner,
    };
    if (op === 'spare') {
      if (keyholder) next.spare = { id: keyholder.id, label: keyholder.player.name };
      else delete next.spare;
    }
    if ([...players.values()].some((p) => refused(l, next, p.player.pos, p.id)))
      return error('Ask the visitor to step out before locking this room.');
    if (
      solids(book, l, next).some((s) =>
        [...players.values()].some((person) => fit(s, person.player.pos)),
      )
    )
      return error('A traveler is standing there. Leave the square clear.');
    if (!store.build(a.id, result.player, id, next)) {
      rows = store.plots();
      map.applyPlots(rows);
      return error('The ledger changed. Check again.');
    }
    if (op === 'release') helpers.delete(id);
    a.player = result.player;
    rows[id] = next;
    map.applyPlots(rows);
    return { type: 'notice', message: result.receipt };
  }
  function section(p) {
    const l = inside(lots, rows, p);
    return l ? `${l.id}:${room(l, p)}` : null;
  }
  function visible(a, p) {
    const l = inside(lots, rows, p);
    return !l || !refused(l, rows[l.id], p, a.id);
  }
  return { view, act, leave, station, section, visible };
}
