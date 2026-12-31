import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { room, play, view } from '../core/play.js';
// Played on 1.6.0: water Daisy Lane, unlock and wear Rosewater and keep Purl as the passenger.
const previous = {
  version: 7,
  haven: {
    meadow: {
      roof: 'bell',
      wet: true,
      gifts: {
        pea: 'self',
        rosie: 'self',
        purl: 'self',
      },
    },
  },
  rescues: ['meadow'],
  rider: 'purl',
  camp: {
    biscuits: 2,
    bakes: 0,
    bonds: {},
  },
  press: {},
  positions: {},
  dyes: ['classic', 'rosewater'],
  dye: 'rosewater',
  tea: 0,
  warm: false,
  flights: 0,
  best: 0,
  lanterns: false,
  book: {
    best: {},
    last: null,
    bait: false,
    claimed: [],
  },
  hat: 'none',
  hats: ['none'],
  stamps: [],
  inbox: [],
  hunts: 0,
  orders: 0,
  orderDay: 0,
  pass: 0,
  chowder: 0,
  day: 1,
  place: 'meadow',
  bag: {
    potato: 1,
    carrot: 1,
    berry: 0,
    mint: 0,
    corn: 0,
    wood: 1,
    reed: 0,
    honey: 0,
    opal: 0,
    fish: 0,
    relic: 0,
    cap: 0,
    silk: 0,
    conch: 0,
    pearl: 3,
    chowder: 0,
    taffy: 0,
    pie: 0,
    tea: 0,
    bun: 0,
    soup: 0,
  },
  built: [],
  shown: [],
  friends: [],
  pet: null,
  visited: ['meadow'],
  bite: 0,
  forage: 18000,
  stats: {
    harvest: 4,
    fish: 0,
    ruins: 0,
  },
  beds: [null, null, null],
};
const act = (s, type, data = {}, i = 0) => play(s, i, { type, ...data }, 1000, () => 0);
const empty = { records: {}, flag: null };
test('the Derby keeps v7 gifts, passenger and dye intact; unreadable records never become a fresh journal', () => {
  const h = restore(previous);
  assert.deepEqual(h, {
    ...previous,
    version: 14,
    gem: fresh(0).gem,
    reef: fresh(0).reef,
    nook: fresh(0).nook,
    air: { rings: [], letters: [], lit: {}, dragon: null, wing: 'dawn', gifts: {}, dock: 'spire' },
    cafe: { book: {}, awning: 'poppy' },
    moon: { routes: {}, spirit: null },
    derby: empty,
  });
  assert.deepEqual(h.derby, fresh(0).derby);
  assert.deepEqual(restore(h), h);
  for (const bad of [
    null,
    [],
    { records: null, flag: null },
    { records: { oops: {} }, flag: null },
    { records: {}, flag: 'lake' },
  ])
    assert.throws(() => restore({ ...h, derby: bad }));
});

test('leg scoring: energy caps, terrain, slipstream and dashing while exhausted', async () => {
  const { stride, runPlan } = await import('../core/sprint.js');
  assert.deepEqual(stride('p', 'g', 2, 'd'), { meters: 6, energy: 3, draft: true });
  assert.deepEqual(stride('b', 's', 3, 'g'), { meters: 3, energy: 4, draft: false });
  assert.deepEqual(stride('w', 'd', 2, 's'), { meters: 7, energy: 0, draft: false });
  assert.deepEqual(stride('m', 'd', 4, 'g'), { meters: 2, energy: 2, draft: false });
  assert.throws(() => stride('w', 'd', 1, 'g'));
  assert.throws(() => stride('.', 'constructor', 3, 'g'));
  assert.throws(() => runPlan('meadow', 'dd', 'gg'));
});

const boot = (s = room([fresh(0)]), opts = {}, i = 0) =>
  act(
    s,
    'lineUp',
    { course: 'meadow', mode: 'solo', racer: 'sprig', after: view(s, i).race?.id ?? 0, ...opts },
    i,
  );
const pick = (s, move, i = 0) => {
  const r = view(s, i).race;
  return act(s, 'raceStep', { id: r.id, leg: r.mine.plan.length, move }, i);
};
const finish = (s, plan) => [...plan].reduce((s, m) => pick(s, m), s);
test('racing is free; only rescued entrants or Sprig start and the pace plan stays hidden', () => {
  const h = restore(previous);
  const s = boot(room([h]), { racer: 'purl' });
  const r = view(s, 0).race;
  assert.equal(r.mine.racer, 'purl');
  assert.equal(r.rival.plan, '');
  assert.equal(r.mode, 'solo');
  assert.equal(r.pick, null);
  assert.deepEqual(s.homes[0], h);
  assert.throws(() => boot(s));
  assert.throws(() => boot(undefined, { racer: 'pea' }));
  assert.throws(() => boot(undefined, { racer: 'constructor' }));
  assert.throws(() => boot(undefined, { mode: 'echo' }));
  let t = pick(s, 'd');
  assert.equal(view(t, 0).race.mine.plan, 'd');
  assert.equal(view(t, 0).race.rival.plan.length, 1);
  assert.throws(() => pick(t, 'd'));
  assert.throws(() => act(t, 'raceStep', { id: r.id, leg: 0, move: 's' }));
  assert.throws(() => pick(t, '__proto__'));
  assert.deepEqual(t.homes[0], h);
});

import { tracks, circuits } from '../content/derby.js';
import { runPlan } from '../core/sprint.js';
const stars = {
  meadow: 'gsdggdd',
  lake: 'dsgggdd',
  grove: 'dsdgdgg',
  peak: 'ggddsgd',
  hollow: 'gdgdgsd',
  cove: 'dsdsdgd',
};
test('first finish and gold pay once, echo uses the best input plan rather than a copied distance', () => {
  let s = finish(boot(), 'ggggggg');
  const r = view(s, 0).race;
  assert.equal(r.prize.pearl, 1);
  assert.equal(r.prize.biscuit, 0);
  assert.throws(() => pick(s, 'g'));
  assert.equal(s.homes[0].bag.pearl, 1);
  assert.equal(s.homes[0].derby.records.meadow.plan, 'ggggggg');
  assert.throws(() => act(s, 'pennant', { id: 'meadow' }));
  assert.throws(() => act(s, 'dye', { id: 'victory' }));
  s = finish(boot(s), stars.meadow);
  const gold = view(s, 0).race;
  assert.equal(gold.prize.biscuit, 1);
  assert.equal(gold.prize.pearl, 0);
  assert.equal(s.homes[0].derby.flag, 'meadow');
  const best = structuredClone(s.homes[0]);
  s = finish(boot(s, { mode: 'echo' }), 'sssssss');
  assert.deepEqual(s.homes[0], best);
  assert.equal(view(s, 0).race.rival.plan, stars.meadow);
  assert.deepEqual(restore(s.homes[0]), best);
  assert.throws(() => boot(s, { after: 0 }));
});
test('each pace setter is beatable, all six gold flags unlock a shell, and no illegal tape loads', () => {
  let s = room([fresh(0)]);
  for (const course of circuits) {
    const track = tracks[course],
      mine = runPlan(course, stars[course], track.pace);
    assert.ok(mine.meters >= track.gold);
    assert.ok(mine.meters > runPlan(course, track.pace, stars[course]).meters);
    s = finish(boot(s, { course }), stars[course]);
    s = act(s, 'pennant', { id: course });
    assert.equal(restore(s.homes[0]).derby.flag, course);
  }
  s = act(s, 'dye', { id: 'victory' });
  const h = restore(s.homes[0]);
  assert.equal(h.dye, 'victory');
  assert.equal(h.camp.biscuits, circuits.length);
  assert.equal(h.bag.pearl, circuits.length);
  assert.equal(act(s, 'pennant', { id: null }).homes[0].derby.flag, null);
  const old = h.derby.records.meadow;
  for (const bad of [
    { racer: 'purl' },
    { racer: 'constructor' },
    { plan: 'ddddddd' },
    { plan: 'g' },
    { other: 'zzzzzzz' },
    { other: 'ddddddd' },
    { other: null },
  ]) {
    const damaged = structuredClone(h);
    damaged.derby.records.meadow = { ...old, ...bad };
    assert.throws(() => restore(damaged));
  }
  assert.throws(() => restore({ ...h, dyes: ['classic'], dye: 'classic' }));
});

const pair = () => act(room([restore(previous), fresh(0)]), 'bridge');
const invite = (s, seat = 0) => boot(s, { mode: 'duel', bridge: s.bridgeId }, seat);
const join = (s, i = 1) => act(s, 'joinDerby', { id: view(s, i).race.id, racer: 'sprig' }, i);
test('only invited guests can accept and the first move stays secret until both lock in', () => {
  let s = pair();
  assert.throws(() => boot(s, { mode: 'duel', bridge: 0 }));
  s = invite(s);
  assert.equal(view(s, 0).race.invite, 'sent');
  assert.equal(view(s, 1).race.invite, 'received');
  assert.throws(() => join(s, 0));
  assert.throws(() => pick(s, 'g'));
  assert.throws(() => boot(s));
  const id = view(s, 1).race.id;
  assert.throws(() => act(s, 'joinDerby', { id, racer: 'purl' }, 1));
  s = join(s);
  assert.throws(() => join(s));
  const a = pick(s, 'd', 1),
    b = pick(s, 'g', 1);
  assert.deepEqual(view(a, 0), view(b, 0));
  assert.equal(view(a, 1).race.pick, 'd');
  assert.equal(view(a, 0).race.ready, true);
  assert.throws(() => pick(a, 's', 1));
  s = pick(a, 'g');
  assert.equal(view(s, 0).race.rival.plan, 'd');
  assert.equal(view(s, 1).race.rival.plan, 'g');
  assert.throws(() => act(s, 'raceStep', { id, leg: 0, move: 'g' }));
  assert.throws(() => pick(s, 'd', 1));
  for (let j = 1; j < 7; j++) {
    s = pick(s, stars.meadow[j]);
    s = pick(s, tracks.meadow.pace[j], 1);
  }
  assert.equal(view(s, 0).race.prize.biscuit, 1);
  assert.equal(view(s, 1).race.prize.pearl, 1);
  assert.equal(view(s, 1).race.prize.biscuit, 0);
  assert.equal(view(s, 1).peer.pennant, 'meadow');
  assert.ok(!view(s, 1).peer.derby);
  assert.throws(() => pick(s, 'g'));
  s = invite(s, 1);
  assert.equal(view(s, 0).race.invite, 'received');
  s = act(s, 'scrubRace', { id: s.meet.id });
  assert.equal(view(s, 1).race.prize.pearl, 1);
});

import { directory } from '../server/rooms.js';
test('a human departure tears up secret picks, a replacement cannot race in their seat and parallel solo courses follow their owner', () => {
  const dir = directory({ load: () => fresh(0), save: () => assert.fail('nothing earned') });
  const seen = {};
  const join = (key, id) => dir.join({ key, send: (v) => (seen[key] = v) }, id);
  const a = join('a'),
    b = join('b', seen.a.room);
  a.act({ type: 'bridge' });
  const request = {
    type: 'lineUp',
    after: 0,
    mode: 'duel',
    course: 'lake',
    racer: 'sprig',
    bridge: seen.a.bridgeId,
  };
  b.act(request);
  const id = seen.b.race.id;
  a.act({ type: 'joinDerby', id, racer: 'sprig' });
  b.act({ type: 'raceStep', id, move: 'd', leg: 0 });
  a.leave();
  assert.equal(seen.b.race, null);
  const c = join('c', seen.b.room);
  assert.equal(seen.c.race, null);
  assert.throws(() => c.act({ type: 'raceStep', id, move: 'g', leg: 0 }));
  c.act({ type: 'bridge' });
  assert.throws(() => c.act(request));
  c.act({ ...request, mode: 'solo', course: 'grove' });
  assert.equal(seen.b.race, null);
  assert.throws(() => b.act({ ...request, bridge: seen.b.bridgeId }));
  b.act({ ...request, mode: 'solo' });
  const key = seen.c.race.id;
  c.act({ type: 'raceStep', id: key, move: 'g', leg: 0 });
  b.leave();
  assert.equal(seen.c.race.mine.plan, 'g');
  assert.equal(seen.c.race.course, 'grove');
  c.act({ type: 'scrubRace', id: key });
  assert.equal(seen.c.race, null);
  c.leave();
});

test('no journal writes for hidden moves; both final payouts retry together after failed persistence', () => {
  let calls = 0,
    history;
  const d = directory({
    load: () => fresh(0),
    save: (keys, rows) => {
      if (++calls === 1) throw Error('busy');
      history = structuredClone({ keys, rows });
    },
  });
  const last = {};
  const host = d.join({ key: 'a', send: (v) => (last.a = v) });
  const friend = d.join({ key: 'b', send: (v) => (last.b = v) }, last.a.room);
  host.act({ type: 'bridge' });
  friend.act({
    type: 'lineUp',
    after: 0,
    mode: 'duel',
    racer: 'sprig',
    course: 'meadow',
    bridge: last.b.bridgeId,
  });
  const id = last.a.race.id;
  host.act({ type: 'joinDerby', id, racer: 'sprig' });
  const step = (who, leg) => who.act({ type: 'raceStep', id, leg, move: stars.meadow[leg] });
  for (let leg = 0; leg < 6; leg++) {
    step(host, leg);
    step(friend, leg);
  }
  step(friend, 6);
  assert.equal(calls, 0);
  assert.throws(() => step(host, 6), /busy/);
  assert.equal(last.b.home.bag.pearl, 0);
  assert.equal(last.b.race.pick, 'd');
  assert.equal(last.a.race.mine.plan.length, 6);
  step(host, 6);
  assert.equal(calls, 2);
  assert.deepEqual(history.keys, ['a', 'b']);
  for (const h of history.rows) {
    assert.equal(restore(h).bag.pearl, 1);
    assert.equal(h.derby.flag, 'meadow');
  }
  assert.throws(() => step(host, 6));
  host.leave();
  assert.equal(last.b.race.prize.pearl, 1);
  friend.leave();
});
