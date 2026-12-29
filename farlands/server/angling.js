import { randomInt } from 'node:crypto';
import { land, unavailable } from '../core/fishing.js';
import { castingSpot } from '../world/pond.js';
const error = (message) => ({ type: 'error', message });
const started = () => ({ type: 'started' });
// No catch is rolled until the final valid pull. A cast and its input stage
// belong to this connection alone, never to the durable traveler.
export function angling(book, store, clock) {
  let serial = 0;
  const docks = new Map(book.stations.filter((s) => s.kind === 'pier').map((s) => [s.id, s]));
  function cast(a, { id, fish, ease }) {
    if (a.job) return error('Finish your activity first.');
    const site = docks.get(id);
    if (!castingSpot(a.player.pos, site)) return error('Stand on the marked end of the pier.');
    const issue = unavailable(book, a.player, fish, id);
    if (issue) return error(issue);
    a.job = {
      site,
      action: 'fish',
      fish,
      ticket: ++serial,
      stage: 0,
      ms: ease === true ? book.fishing.relaxed : book.fishing.window,
      signal: clock() + randomInt(1450, 3201),
    };
    a.moving = false;
    return started();
  }
  function pull(a, { ticket, stage }) {
    const j = a.job,
      now = clock();
    if (j?.action !== 'fish' || j.ticket !== ticket || j.stage !== stage)
      return error('That tug has passed.');
    if (now < j.signal || now >= j.signal + j.ms || !castingSpot(a.player.pos, j.site)) {
      a.job = null;
      return error(
        now < j.signal ? 'Too soon · wait for the float to dip.' : 'The fish got away. Cast again.',
      );
    }
    const f = book.fishing.species[j.fish];
    if (j.stage < f.pulls) {
      j.stage++;
      j.signal = now + randomInt(800, 1851);
      return started();
    }
    const result = land(book, a.player, j.fish, randomInt(f.min, f.max + 1));
    a.job = null;
    if (result.error) return error(result.error);
    store.save(a.id, result.player);
    a.player = result.player;
    return { type: 'notice', message: result.message, catch: j.fish };
  }
  return { cast, pull };
}
export function fishingPose(book, j, now, owner) {
  const ready = now >= j.signal && now < j.signal + j.ms;
  const pose = { id: j.site.id, action: 'fish', ready };
  if (!owner) return pose;
  return {
    ...pose,
    ticket: j.ticket,
    stage: j.stage,
    fish: j.fish,
    pulls: book.fishing.species[j.fish].pulls,
    wait: Math.max(0, j.signal - now),
    ms: j.ms,
    elapsed: Math.min(j.ms, Math.max(0, now - j.signal)),
  };
}
