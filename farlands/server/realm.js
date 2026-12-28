import { distance, drain, eat, forage, crowned } from '../core/harvest.js';
import { makeWorld } from '../world/terrain.js';
import { activities } from './activities.js';
import { roomAt } from '../world/village.js';
import { stride, walk } from './stride.js';

export const capacity = 32;
export function realm(book, store, clock = () => performance.now(), skyClock) {
  const map = makeWorld(book),
    players = new Map(),
    delays = store.delays(Date.now());
  const jobs = activities(book, store, players, clock);
  let serial = 0,
    lastSave = Date.now(),
    lastStats = Date.now();
  function enter(id, player) {
    // Schema 1 remains additive. Existing bars and inventory win over defaults.
    const stats = { ...player.stats };
    for (const [key, s] of Object.entries(book.stats)) stats[key] ??= s.start;
    player = { ...player, stats, pos: map.recover(player.pos) };
    const actor = {
      id,
      number: ++serial,
      player,
      stride: stride(clock()),
      angle: 0,
      moving: false,
      next: 0,
      job: null,
      report: null,
    };
    players.set(id, actor);
    return actor;
  }
  function leave(actor) {
    if (players.get(actor.id) !== actor) return;
    players.delete(actor.id);
    store.save(actor.id, actor.player);
  }
  function tick(now) {
    const at = clock();
    const advance = now - lastStats >= 1000,
      save = now - lastSave >= 10000;
    for (const actor of players.values()) {
      if (at >= actor.stride.until) actor.moving = false;
      if (advance) actor.player = drain(book, actor.player, 1);
      jobs.settle(actor, at);
      if (save) store.save(actor.id, actor.player);
    }
    if (advance) lastStats = now;
    if (save) lastSave = now;
    for (const [site, until] of delays) if (until <= now) delays.delete(site);
  }
  function act(actor, command, now) {
    const { type, id } = command;
    if (type === 'walk') {
      if (!walk(map, actor, command, clock())) return { type: 'resync' };
      if (command.spans.some(([x, z]) => x || z)) jobs.cancel(actor);
      return;
    }
    if (type === 'cancel') {
      jobs.cancel(actor);
      return { type: 'cancelled' };
    }
    if (typeof id !== 'string' || !['pick', 'eat', 'use'].includes(type)) return;
    if (actor.job) return { type: 'error', message: 'Finish or stop your current activity first.' };
    if (type === 'use') return jobs.begin(actor, command);
    if (now < actor.next) return { type: 'error', message: 'One moment — try again.' };
    if (type === 'pick' && roomAt(actor.player.pos, book.buildings))
      return { type: 'error', message: 'Step outside to gather.' };
    let result;
    if (type === 'pick')
      result = forage(book, actor.player, map.lookup.get(id), delays.get(id) ?? 0, now);
    else if (type === 'eat') result = eat(book, actor.player, id);
    else return;
    if (result.error) return { type: 'error', message: result.error };
    if (type === 'pick') {
      if (!store.commit(actor.id, result.player, id, result.until, now))
        return { type: 'error', message: 'Picked already.' };
      delays.set(id, result.until);
    } else store.save(actor.id, result.player);
    actor.player = result.player;
    actor.next = now + 190;
    return { type: 'notice', ...result.notice };
  }
  function snapshot(actor, now) {
    const others = [];
    for (const p of players.values()) {
      if (p === actor || distance(p.player.pos, actor.player.pos) > 46) continue;
      others.push({
        number: p.number,
        pos: p.player.pos,
        angle: p.angle,
        moving: p.moving,
        name: p.player.name,
        crown: crowned(book, p.player),
        activity: jobs.pose(p),
      });
    }
    const nearby = {};
    for (const [id, until] of delays) {
      const s = map.lookup.get(id);
      if (s && distance(s, actor.player.pos) < 68) nearby[id] = until;
    }
    return {
      type: 'state',
      ack: actor.stride.ack,
      skyTime: skyClock ? skyClock() : now,
      protocol: 3,
      activity: jobs.pose(actor, true),
      report: actor.report,
      now,
      me: actor.player,
      others,
      number: actor.number,
      angle: actor.angle,
      moving: actor.moving,
      delays: nearby,
    };
  }
  return { players, enter, leave, act, tick, snapshot };
}
