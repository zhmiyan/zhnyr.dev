import { group, workshop } from './cast/clay.js';
import { makePlayer } from './cast/player.js';
import { makeFriend } from './cast/friends.js';
import { makeGuard } from './cast/guards.js';
import { topple } from './cast/flop.js';
import { loadChampion } from './cast/champion.js';

export function createActors(scene) {
  const stage = group(scene, 'actors');
  const kit = workshop();
  const unload = loadChampion(kit);
  const player = makePlayer(stage, kit);
  const live = new Map();
  const fallen = new Set();
  let closed = false, frame = 0, time = 0;

  function release(actor) {
    actor.root.removeFromParent();
    actor.dispose?.();
  }
  function clear() {
    live.forEach(release);
    live.clear();
    fallen.forEach(release);
    fallen.clear();
    player.reset();
  }
  function sync(entity, make, s, dt) {
    let actor = live.get(entity.id);
    const upgrade = entity.kind === 'champion' && kit.knight && !actor?.rig?.tips;
    if (!actor || actor.kind !== entity.kind || upgrade) {
      if (actor) release(actor);
      actor = make(stage, kit, entity);
      live.set(entity.id, actor);
    }
    actor.frame = frame;
    actor.update(entity, s, dt);
  }
  function update(s, dt = 0) {
    if (closed) return;
    if (s.time < time) clear(); // checkpoint / restart, including reused IDs
    time = s.time;
    frame++;
    dt = Math.min(.1, Math.max(0, dt));
    player.pose(s, dt);
    for (const enemy of s.enemies) sync(enemy, makeGuard, s, dt);
    for (const ally of s.allies) sync(ally, makeFriend, s, dt);
    for (const [id, actor] of live) {
      if (actor.frame === frame) continue;
      live.delete(id);
      const kill = actor.rig && s.events.find(e => e.type === 'kill' && e.target === id);
      if (kill) {
        const source = s.allies.find(a => a.id === kill.source) || s.player;
        fallen.add(topple(actor, kill, source, kit));
      } else release(actor);
    }
    for (const doll of fallen) {
      if (!doll.update(dt)) { release(doll); fallen.delete(doll); }
    }
  }
  function dispose() {
    if (closed) return;
    closed = true;
    clear();
    unload();
    stage.removeFromParent();
    kit.dispose();
  }
  return { update, dispose, player:player.root, actor:id=>live.get(id)?.root };
}
