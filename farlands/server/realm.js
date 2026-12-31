import { mines } from './quarry.js';
import { gardens } from './garden.js';
import { angling } from './angling.js';
import { distance, drain, eat, forage } from '../core/harvest.js';
import { current, dress, equip, recall, wreath } from '../core/threads.js';
import { makeWorld } from '../world/terrain.js';
import { activities } from './activities.js';
import { roomAt } from '../world/village.js';
import { stride, walk } from './stride.js';

import { gestures } from './gestures.js';
import { deeds } from './deeds.js';
import { counter } from './market.js';
export const capacity = 32;
export function realm(book, store, clock = () => performance.now(), skyClock) {
  const map = makeWorld(book),
    players = new Map(),
    delays = store.delays(Date.now());
  const rods = angling(book, store, clock);
  const land = deeds(book, store, players, map);
  const market = counter(book, store);
  const quarry = mines(book, store, players);
  const garden = gardens(book, store, players, land.station);
  const jobs = activities(book, store, players, clock, land.station);
  const social = gestures(book, players, clock, land.section);
  let serial = 0,
    lastSave = Date.now(),
    lastStats = Date.now();
  function enter(id, player) {
    // Schema 1 remains additive. Existing bars and inventory win over defaults.
    const stats = { ...player.stats };
    for (const [key, s] of Object.entries(book.stats)) stats[key] ??= s.start;
    player = { ...player, stats, pos: map.recover(player.pos, id) };
    const actor = {
      id,
      number: ++serial,
      player,
      stride: stride(clock()),
      angle: 0,
      moving: false,
      next: 0,
      changeAt: 0,
      job: null,
      link: null,
      emoteAt: 0,
      inviteAt: 0,
      receiveAt: 0,
      report: null,
    };
    players.set(id, actor);
    return actor;
  }
  function leave(actor) {
    if (players.get(actor.id) !== actor) return;
    social.clear(actor);
    land.leave(actor);
    quarry.depart(actor, true);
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
      garden.depart(actor);
      quarry.depart(actor);
      social.settle(actor);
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
      if (!walk(map.forTraveler(actor.id), actor, command, clock())) return { type: 'resync' };
      if (command.spans.some(([x, z]) => x || z)) {
        garden.depart(actor);
        quarry.depart(actor);
        jobs.cancel(actor);
        social.clear(actor);
      }
      return;
    }
    if (['emote', 'invite', 'accept', 'decline', 'stopGesture'].includes(type))
      return social.act(actor, command, now);
    if (type === 'quarry') {
      const event = quarry.act(actor, command, now);
      if (event.type === 'notice') social.clear(actor);
      return event;
    }
    if (type === 'farm') {
      const event = garden.act(actor, command, now);
      if (event.type === 'notice') social.clear(actor);
      return event;
    }
    if (type === 'cast') {
      const event = rods.cast(actor, command);
      if (event.type === 'started') social.clear(actor);
      return event;
    }
    if (type === 'reel') return rods.pull(actor, command);
    if (type === 'build') {
      const event = land.act(actor, command);
      if (event.type === 'notice') social.clear(actor);
      return event;
    }
    if (type === 'trade') {
      const event = market.trade(actor, command, now);
      if (event.type === 'notice') social.clear(actor);
      return event;
    }
    if (type === 'cancel') {
      jobs.cancel(actor);
      return { type: 'cancelled' };
    }
    if (['dress', 'equip', 'recall'].includes(type)) {
      if (actor.job)
        return { type: 'error', message: 'Finish or stop your activity before changing.' };
      if (clock() < actor.changeAt) return { type: 'error', message: 'One moment — try again.' };
      const result =
        type === 'equip'
          ? equip(book, actor.player, command.slot, id)
          : type === 'recall'
            ? recall(book, actor.player, command.slot)
            : dress(book, actor.player, command);
      if (result.error) return { type: 'error', message: result.error };
      store.save(actor.id, result.player);
      actor.player = result.player;
      social.clear(actor);
      actor.changeAt = clock() + 200;
      return {
        type: 'notice',
        message:
          type === 'equip'
            ? 'Gear changed'
            : type === 'dress' && command.slot !== undefined
              ? 'Outfit saved & worn'
              : 'Outfit worn',
      };
    }
    if (typeof id !== 'string' || !['pick', 'eat', 'use'].includes(type)) return;
    if (actor.job) return { type: 'error', message: 'Finish or stop your current activity first.' };
    if (type === 'use') {
      const event = jobs.begin(actor, command);
      if (event.type !== 'error') social.clear(actor);
      return event;
    }
    if (now < actor.next) return { type: 'error', message: 'One moment — try again.' };
    if (
      type === 'pick' &&
      (land.section(actor.player.pos) || roomAt(actor.player.pos, book.buildings))
    )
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
    social.clear(actor);
    actor.next = now + 190;
    return { type: 'notice', ...result.notice };
  }
  function snapshot(actor, now) {
    const others = [];
    for (const p of players.values()) {
      if (
        p === actor ||
        distance(p.player.pos, actor.player.pos) > 46 ||
        !land.visible(actor, p.player.pos)
      )
        continue;
      others.push({
        number: p.number,
        pos: p.player.pos,
        angle: p.angle,
        moving: p.moving,
        name: p.player.name,
        crown: wreath(book, p.player),
        look: current(book, p.player),
        activity: jobs.pose(p),
        gesture: social.pose(p),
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
      protocol: 10,
      quarry: quarry.view(actor, now),
      ...garden.view(actor, now),
      plots: land.view(actor),
      orders: market.orders(now),
      activity: jobs.pose(actor, true),
      gesture: social.pose(actor),
      invite: social.invite(actor),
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
