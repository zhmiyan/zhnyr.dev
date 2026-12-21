import test from 'node:test';
import assert from 'node:assert/strict';
import { species } from '../content/shoals.js';

import { RuleError } from '../core/rules.js';
import { freshBook, logCatch, shoals, validBook } from '../core/shoals.js';

function home(place = 'meadow') {
  return { place, book: freshBook(), bag: { fish: 5, berry: 1, pearl: 0 }, stats: { fish: 9 } };
}

const waters = ['meadow', 'lake', 'grove', 'peak', 'hollow', 'cove'];
const local = (place, rare) =>
  Object.keys(species).filter((id) => species[id].place === place && species[id].rare === rare);

test('each water has a distinct pair of fish with its own field notes and size range', () => {
  const fish = Object.values(species);
  assert.equal(fish.length, 12);
  for (const place of waters) {
    assert.equal(local(place, false).length, 1);
    assert.equal(local(place, true).length, 1);
  }
  for (const prop of ['name', 'note']) {
    assert.ok(fish.every((f) => typeof f[prop] === 'string' && f[prop].trim()));
    assert.equal(new Set(fish.map((f) => f[prop])).size, fish.length);
  }
  for (const { min, max } of fish)
    assert.ok(Number.isInteger(min) && Number.isInteger(max) && min > 0 && max > min);
});

test('a first free reel in every water finds the local fish without doubling Moonfin', () => {
  const h = home();
  for (const place of waters) {
    h.place = place;
    const [id] = local(place, false);
    const notice = logCatch(h, () => 0.99999);
    assert.ok(notice.includes(species[id].name));
    assert.deepEqual(h.book.last, { id, size: species[id].max });
    assert.equal(h.book.best[id], species[id].max);
  }
  assert.deepEqual(h.bag, { fish: 5, berry: 1, pearl: 0 });
  assert.equal(h.stats.fish, 9);
  assert.deepEqual(freshBook().best, {});
});

test('free reels can find both species; only longer fish replace a personal best', () => {
  const h = home('lake');
  const [normal] = local(h.place, false);
  const [rare] = local(h.place, true);
  assert.match(
    logCatch(h, () => 0),
    /new/i,
  );
  assert.equal(h.book.best[normal], species[normal].min);
  const rolls = [0.74, 0.99999];
  assert.match(
    logCatch(h, () => rolls.shift()),
    /best/i,
  );
  assert.equal(h.book.best[normal], species[normal].max);
  assert.doesNotMatch(
    logCatch(h, () => 0),
    /best|new/i,
  );
  assert.equal(h.book.best[normal], species[normal].max);
  assert.deepEqual(h.book.last, { id: normal, size: species[normal].min });
  logCatch(h, () => 0.75);
  assert.equal(h.book.last.id, rare);
  assert.equal(Object.keys(h.book.best).length, 2);
});

test('one Sunberry reserves one rare catch, even in new waters; no stacks or overdrafts', () => {
  for (const place of waters) {
    const h = home(place);
    h.bag.berry = 2;
    shoals.bait(h, {});
    assert.equal(h.bag.berry, 1);
    assert.equal(h.book.bait, true);
    assert.throws(() => shoals.bait(h, {}), RuleError);
    assert.equal(h.bag.berry, 1);
    h.book = JSON.parse(JSON.stringify(h.book));
    logCatch(h, () => 0);
    assert.equal(h.book.last.id, local(place, true)[0]);
    assert.equal(h.book.bait, false);
    logCatch(h, () => 0.99);
    assert.equal(h.book.last.id, local(place, false)[0]);
    shoals.bait(h, {});
    logCatch(h, () => 0);
    assert.equal(h.book.last.id, local(place, true)[0]);
    assert.throws(() => shoals.bait(h, {}), RuleError);
    assert.equal(h.bag.berry, 0);
    assert.equal(h.book.bait, false);
  }
});

test('only distinct finds unlock pearl prizes, each paid once at the authored price', () => {
  const h = home();
  const claim = (id) => shoals.claimPearls(h, { id, pearls: 99 });
  for (let i = 0; i < 5; i++) logCatch(h, () => 0);
  assert.throws(() => claim(3), RuleError);
  let found = 0;
  for (const place of waters) {
    h.place = place;
    for (let i = 0; i < 2; i++) {
      const result = logCatch(h, () => 0.99);
      found++;
      if (found % 3) continue;
      assert.match(result, /prize/i);
      const before = h.bag.pearl;
      claim(found);
      h.book = JSON.parse(JSON.stringify(h.book));
      assert.throws(() => claim(found), RuleError);
      assert.equal(h.bag.pearl, before + found / 3);
    }
  }
  for (const id of [null, '3', 'toString', 1, 2.5, 13, [6]])
    assert.throws(() => claim(id), RuleError);
  assert.equal(h.bag.pearl, 10);
  assert.deepEqual(h.book.claimed, [3, 6, 9, 12]);
});

test('a journal round-trips while baited, after claims and with a smaller last catch', () => {
  const h = home();
  const reload = () => {
    h.book = JSON.parse(JSON.stringify(h.book));
    assert.equal(validBook(h.book), true);
  };
  reload();
  shoals.bait(h, {});
  reload();
  logCatch(h, () => 0);
  reload();
  logCatch(h, () => 0);
  h.place = 'cove';
  logCatch(h, () => 0.99);
  shoals.claimPearls(h, { id: 3 });
  logCatch(h, () => 0);
  reload();
  assert.ok(h.book.last.size < h.book.best[h.book.last.id]);
  assert.throws(() => shoals.claimPearls(h, { id: 3 }), RuleError);
});

test('reject malformed records, impossible lengths, unknown fish and unearned claims', () => {
  const h = home();
  logCatch(h, () => 0);
  const { id, size } = h.book.last;
  const { max } = species[id];
  for (const value of [null, false, [], {}, 'book', undefined])
    assert.equal(validBook(value), false);
  for (const bad of [
    { extra: true },
    { bait: 1 },
    { claimed: null },
    { claimed: [3] },
    { claimed: [1] },
    { best: null },
    { best: [] },
    { best: {} },
    { best: { constructor: size } },
    { best: { [id]: max + 1 } },
    { best: { [id]: size - 1 } },
    { best: { [id]: size + 0.5 } },
    { last: null },
    { last: { id: [id], size } },
    { last: { id, size: max } },
    { last: { id, size: 0 } },
    { last: { id, size: String(size) } },
    { last: { id: local(h.place, true)[0], size } },
  ])
    assert.equal(validBook({ ...h.book, ...bad }), false, JSON.stringify(bad));
  for (const place of waters) {
    h.place = place;
    logCatch(h, () => 0);
  }
  for (const claimed of [[3, 3], ['3'], [0], [4], [6, 9]])
    assert.equal(validBook({ ...h.book, claimed }), false);
});
