import { fishingPose } from './angling.js';
import { prepare, restore } from '../core/kitchen.js';
import { reachable } from '../world/village.js';

// A running batch is a cancellable intention, not an inventory reservation in storage.
// Validate at both ends, freeze competing actions, then publish the full result in one save.
export function activities(book, store, players, clock, workshop) {
  const stations = new Map(book.stations.map((s) => [s.id, s]));
  function outcome(p, site, action, recipe, count) {
    if (!reachable(p.pos, site, book.buildings)) return { error: 'Move closer to the station.' };
    if (!site.actions.includes(action)) return { error: 'Wrong station.' };
    const spec = book.activities[action];
    if (action === 'cook') return prepare(book, p, recipe, count, site.kind);
    if (action === 'talk') return { dialogue: site.dialogue };
    if (!spec.effects) return { error: 'Choose a transaction at the counter.' };
    return {
      player: restore(book, p, spec.effects),
      ms: spec.ms,
      message: `${site.name} · ${spec.effects.map((e) => book.stats[e.stat].label).join(' & ')} restored`,
    };
  }
  function begin(a, { id, action, recipe, count }) {
    const site = stations.get(id) ?? workshop?.(a, id);
    const r = outcome(a.player, site, action, recipe, count);
    if (r.error) return { type: 'error', message: r.error };
    if (r.dialogue) return { type: 'dialogue', dialogue: r.dialogue, id };
    if (!r.ms) {
      store.save(a.id, r.player);
      a.player = r.player;
      return { type: 'notice', message: r.message };
    }
    if (
      book.activities[action].exclusive &&
      [...players.values()].some((o) => o.job?.site.id === site.id)
    )
      return { type: 'error', message: 'That bed is occupied. Try the other quilt.' };
    a.job = { site, action, start: clock(), ms: r.ms };
    if (action === 'cook') Object.assign(a.job, { recipe, count });
    a.moving = false;
    return { type: 'started' };
  }
  function end(a, message) {
    a.job = null;
    a.report = { serial: (a.report?.serial || 0) + 1, message };
  }
  function cancel(a) {
    if (a.job) end(a, 'Stopped · nothing spent');
  }
  function settle(a, at) {
    if (a.job?.action === 'fish') {
      if (at >= a.job.signal + a.job.ms) end(a, 'The fish got away. Cast again.');
      return;
    }
    if (!a.job || at - a.job.start < a.job.ms) return;
    const { site, action, recipe, count } = a.job;
    const r = outcome(a.player, site, action, recipe, count);
    if (r.error) return end(a, r.error);
    try {
      store.save(a.id, r.player);
    } catch {
      return end(a, 'Could not save. Nothing spent.');
    }
    a.player = r.player;
    end(a, r.message);
  }
  function pose(a, owner = false) {
    if (!a.job) return null;
    const { site, action, ms, start, recipe, count } = a.job;
    if (action === 'fish') return fishingPose(book, a.job, clock(), owner);
    const publicPose = { id: site.id, action };
    if (!owner) return publicPose;
    return {
      ...publicPose,
      ms,
      elapsed: Math.min(ms, Math.max(0, clock() - start)),
      recipe,
      count,
    };
  }
  return { begin, cancel, settle, pose };
}
