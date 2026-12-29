import { grow, gardenOf } from '../core/garden.js';
import { reachable } from '../world/village.js';
const fail = (message) => ({ type: 'error', message });
const ok = (message) => ({ type: 'notice', message });
// Visitors are current connections, not persistent keys. No guest gets the private farm.
export function gardens(book, store, players, station) {
  const field = book.stations.find((s) => s.id === book.garden.station);
  const near = (a) => reachable(a.player.pos, field);
  function depart(a) {
    if (a.sharing && !near(a)) a.sharing = false;
  }
  function view(a, now) {
    const gardeners = [];
    if (near(a))
      for (const other of players.values()) {
        if (other === a || !other.sharing || !near(other)) continue;
        const farm = gardenOf(other.player);
        gardeners.push({
          number: other.number,
          name: other.player.name,
          rev: farm.rev,
          beds: farm.beds.map((b) => b && { seed: b.seed, helped: b.helped, ready: b.due <= now }),
        });
      }
    return { sharing: !!a.sharing && near(a), gardeners };
  }
  function act(a, cmd, now) {
    const { op, id, host } = cmd;
    if (a.job) return fail('Finish your activity first.');
    const atField = id === field.id && near(a);
    if (!atField) {
      const pot = station(a, id);
      if (pot?.kind !== 'planter' || !reachable(a.player.pos, pot))
        return fail('Visit Honeyfield or your own planter.');
    }
    if (op === 'share') {
      if (!atField || typeof cmd.open !== 'boolean') return fail('Share at Honeyfield only.');
      a.sharing = cmd.open;
      return ok(
        a.sharing ? 'Neighbors may pollinate your beds until you leave.' : 'Garden visits closed.',
      );
    }
    let owner = a;
    if (op === 'pollinate') {
      owner = [...players.values()].find((p) => p.number === host);
      if (!atField || !owner || owner === a || !owner.sharing || !near(owner))
        return fail('That gardener is not accepting visits.');
    } else if (host !== undefined) return fail('Only tend your own beds.');
    const result = grow(book, owner.player, cmd, now);
    if (result.error) return fail(result.error);
    // Synchronous, single-owner write. Publish only after SQLite accepts the complete journal.
    store.save(owner.id, result.player);
    owner.player = result.player;
    if (owner !== a)
      owner.report = {
        serial: (owner.report?.serial || 0) + 1,
        message: `${a.player.name} helped bed ${cmd.bed + 1} · +1 at harvest`,
      };
    return ok(result.message);
  }
  return { depart, view, act };
}
