import test from 'node:test';
import assert from 'node:assert/strict';
import { vale as v } from '../content/vale.js';
import { createPlayer, eat, validate } from '../core/harvest.js';
import { lock } from '../core/threads.js';
import {
  puzzle,
  trace,
  turn,
  rotate,
  cut,
  dig,
  record,
  patterns,
  permission,
} from '../core/quarry.js';
const fresh = () => createPlayer(v, 'Vale');
test('every original circuit can be read from its sockets, starts unlit and reaches the gem without a clock', () => {
  for (const [i, path] of patterns.entries())
    for (const mirror of [false, true])
      for (const jitter of [0, 0.31, 0.78, 0.999]) {
        let b = puzzle(i, mirror, () => jitter);
        const first = structuredClone(b);
        const goal = trace(b).size;
        assert.ok(goal >= 5);
        assert.equal(trace(b).lit.length, 0);
        assert.equal(b.cells.length, 16);
        assert.equal(turn(b, -1), null);
        assert.equal(turn(b, 1.5), null);
        assert.equal(turn(b, '0'), null);
        assert.equal(turn(b, b.cells.indexOf(0)), null);
        let count = 0;
        while (trace(b).next != null) {
          const a = trace(b),
            k = a.next;
          assert.ok(++count <= 3 * goal);
          const before = structuredClone(b);
          const next = turn(b, k);
          assert.ok(next);
          assert.deepEqual(b, before);
          assert.equal(next.cells[k], rotate(b.cells[k]));
          assert.ok(trace(next).lit.length >= a.lit.length);
          for (const j of trace(next).lit) assert.equal(turn(next, j), null);
          b = next;
        }
        assert.equal(trace(b).lit.length, goal);
        assert.equal(trace(b).lit[0], b.start);
        assert.equal(trace(b).lit.at(-1), b.end);
        assert.deepEqual(trace(first).lit, []);
      }
});
test('materials require real ore, cannot be eaten, and refine and set without repeating spends', () => {
  const p = fresh(),
    before = structuredClone(p);
  assert.ok(permission(v, p, 'gloam'));
  assert.ok(dig(v, p, 'gloam', false).error);
  assert.ok(cut(v, p, { op: 'cut', id: 'wheel', seam: 'dawn', rev: 0 }).error);
  let me = dig(v, p, 'dawn', false).player;
  assert.deepEqual(p, before);
  assert.equal(me.bag.sunrock, 2);
  assert.equal(me.xp.mining, 15);
  assert.ok(eat(v, me, 'sunrock').error);
  const gem = { op: 'cut', seam: 'dawn', rev: 1 };
  const made = cut(v, me, gem);
  assert.ok(made.player);
  assert.ok(cut(v, made.player, gem).error);
  assert.equal(made.player.bag.sunrock, undefined);
  assert.equal(made.player.bag.sunstone, 1);
  assert.equal(made.player.xp.refining, 15);
  assert.deepEqual(me.bag, { sunrock: 2 });
  me = made.player;
  const back = v.threads.fields.back.options.starwings;
  assert.ok(lock(v, me, back));
  assert.ok(cut(v, me, { op: 'set', rev: record(me).rev }).error);
  for (const seam of ['tide', 'gloam']) {
    me = dig(v, me, seam, false).player;
    me = cut(v, me, { op: 'cut', seam, rev: record(me).rev }).player;
  }
  assert.equal(lock(v, me, v.threads.fields.hat.options.headlamp), '');
  assert.equal(lock(v, me, v.threads.fields.hat.options.halo), '');
  const a = cut(v, me, { op: 'set', rev: record(me).rev }).player;
  assert.deepEqual(a.bag, {});
  assert.equal(lock(v, a, back), '');
  assert.ok(cut(v, a, { op: 'set', rev: record(a).rev }).error);
  assert.equal(record(a).wings, true);
});
test('a full stack or forged key cannot produce extra loot or burn materials', () => {
  const p = fresh();
  p.bag.sunrock = 29;
  assert.ok(dig(v, p, 'dawn', true).error);
  p.bag.sunrock = 28;
  assert.equal(dig(v, p, 'dawn', true).player.bag.sunrock, 30);
  p.bag.sunstone = 30;
  const a = structuredClone(p);
  for (const seam of ['dawn', 'toString', null, ['dawn'], 'bad'])
    assert.ok(cut(v, p, { op: 'cut', rev: 0, seam }).error);
  assert.deepEqual(a, p);
});
test('a fourth ore and cut work through catalog edits only, invalid definitions are rejected', () => {
  const b = structuredClone(v);
  b.items.chip = { ...b.items.sunrock, name: 'Flint' };
  b.items.flare = { ...b.items.sunstone, name: 'Fire flint' };
  b.quarry.seams.flint = { ...b.quarry.seams.dawn, rough: 'chip', gem: 'flare', gain: 9 };
  b.stations.push({ ...b.stations.find((x) => x.id === 'dawn'), id: 'flint', x: 35, z: 48 });
  validate(b);
  const a = dig(b, fresh(), 'flint', true).player;
  assert.equal(a.bag.chip, 3);
  assert.equal(a.xp.mining, 9);
  assert.deepEqual(cut(b, a, { op: 'cut', seam: 'flint', rev: 1 }).player.bag, {
    chip: 1,
    flare: 1,
  });
  for (const edit of [
    { gain: 0 },
    { level: 101 },
    { gem: 'carrot' },
    { rough: 'sunrock' },
    { cost: -1 },
    { cost: 0 },
    { xp: 0 },
    { rough: 'flare' },
    { tier: 102 },
  ]) {
    const bad = structuredClone(b);
    Object.assign(bad.quarry.seams.flint, edit);
    assert.throws(() => validate(bad), /quarry/i);
  }
});
