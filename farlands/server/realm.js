import { distance, drain, eat, forage, crowned } from '../core/harvest.js';
import { makeWorld } from '../world/terrain.js';

export const capacity = 32;
export function realm(book, store) {
  const map = makeWorld(book),
    players = new Map(),
    delays = store.delays(Date.now());
  const still = { x: 0, z: 0 };
  let serial = 0,
    lastSave = Date.now(),
    lastStats = Date.now();
  function enter(id, player) {
    const actor = {
      id,
      number: ++serial,
      player,
      axis: still,
      angle: 0,
      moving: false,
      stop: 0,
      next: 0,
    };
    players.set(id, actor);
    return actor;
  }
  function leave(actor) {
    if (players.get(actor.id) !== actor) return;
    players.delete(actor.id);
    store.save(actor.id, actor.player);
  }
  function tick(now, dt) {
    const advance = now - lastStats >= 1000,
      save = now - lastSave >= 10000;
    for (const actor of players.values()) {
      if (now > actor.stop) actor.axis = still;
      const axis = actor.axis;
      actor.moving = !!(axis.x || axis.z);
      if (actor.moving) {
        actor.angle = Math.atan2(-axis.x, -axis.z);
        actor.player.pos = map.step(actor.player.pos, axis, dt);
      }
      if (advance) actor.player = drain(book, actor.player, 1);
      if (save) store.save(actor.id, actor.player);
    }
    if (advance) lastStats = now;
    if (save) lastSave = now;
    for (const [site, until] of delays) if (until <= now) delays.delete(site);
  }
  function act(actor, command, now) {
    const { type, x, z, id } = command;
    if (type === 'move') {
      if (Number.isFinite(x) && Number.isFinite(z) && Math.abs(x) <= 1 && Math.abs(z) <= 1) {
        actor.axis = { x, z };
        actor.stop = now + 450;
      }
      return;
    }
    if (typeof id !== 'string' || now < actor.next) return;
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
      });
    }
    const nearby = {};
    for (const [id, until] of delays) {
      const s = map.lookup.get(id);
      if (s && distance(s, actor.player.pos) < 68) nearby[id] = until;
    }
    return {
      type: 'state',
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
