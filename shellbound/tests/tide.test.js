import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { play, room, view } from '../core/play.js';
import { places } from '../content/world.js';
function game(homes = [fresh(0)]) {
  let state = room(homes);
  return {
    go(type, data = {}, seat = 0, time = 1) {
      state = play(state, seat, { type, ...data }, time, () => 0.99);
      return state.homes[seat];
    },
    read(seat = 0) {
      return view(state, seat);
    },
  };
}
test('a starter crop leads to Button and the first letter, then a wearable sailor hat', () => {
  const { go, read } = game([fresh(0), fresh(0)]);
  go('plant', { id: 'corn', slot: 2 });
  go('harvest', { slot: 0 });
  go('travel', { id: 'lake' });
  go('harvest', { slot: 2 });
  go('travel', { id: 'cove' });
  go('gather');
  const h = go('tame');
  assert.equal(h.pet, 'cove');
  assert.equal(h.bag.conch, 1);
  assert.throws(() => go('deliver', { id: 'meadow' }));
  assert.equal(go('deliver', { id: 'cove' }).bag.pearl, 3);
  assert.throws(() => go('deliver', { id: 'cove' }));
  assert.deepEqual(read().home.stamps, ['cove']);
  assert.equal(go('wear', { id: 'sailor' }).bag.pearl, 1);
  assert.equal(read(1).peer.hat, 'sailor');
  assert.ok(!read(1).peer.stamps);
  go('wear', { id: 'none' });
  assert.equal(go('wear', { id: 'sailor' }).bag.pearl, 1);
  assert.throws(() => go('wear', { id: 'crown' }));
});

test('one real v2 journal upgrades with lantern progress, stored positions and old supplies intact', () => {
  const old = {
    version: 2,
    positions: { bench: 'bank', mill: 'ridge' },
    dyes: ['classic', 'lagoon'],
    dye: 'lagoon',
    tea: 2,
    warm: true,
    flights: 5,
    best: 13,
    lanterns: true,
    day: 13,
    place: 'hollow',
    bag: {
      potato: 0,
      carrot: 1,
      berry: 0,
      mint: 1,
      wood: 5,
      reed: 1,
      honey: 0,
      opal: 0,
      fish: 1,
      relic: 0,
      cap: 1,
      silk: 5,
      pie: 1,
      tea: 0,
      bun: 0,
      soup: 0,
    },
    built: ['bench', 'mill'],
    shown: ['bench'],
    friends: ['hollow'],
    pet: 'hollow',
    visited: ['meadow', 'lake', 'hollow'],
    bite: 0,
    forage: 123,
    stats: { harvest: 20, fish: 2, ruins: 0 },
    beds: [{ id: 'potato', ready: 46 }, null, null],
  };
  const h = restore(old);
  assert.equal(h.version, 10);
  assert.deepEqual(h.bag, { ...fresh(0).bag, ...old.bag });
  for (const k of Object.keys(old))
    if (!['version', 'bag'].includes(k)) assert.deepEqual(h[k], old[k]);
  assert.deepEqual(restore(h), h);
  for (const change of [
    { hat: 'crown' },
    { inbox: [{ id: 'lake', wish: 'unknown' }] },
    { stamps: ['lake', 'lake'] },
    { hunts: -5 },
    { orderDay: 14 },
  ])
    assert.throws(() => restore({ ...h, ...change }));
  delete old.bag.silk;
  assert.throws(() => restore(old));
  delete h.bag.pearl;
  assert.throws(() => restore(h));
});
test('postcards require a real stamp and the same bridge, mint one keepsake per port, no private mail projection', () => {
  const { go, read } = game([fresh(0), fresh(0)]);
  go('harvest', { slot: 1 });
  go('gather');
  go('deliver', { id: 'meadow' });
  const card = { id: 'meadow', wish: 'sky' };
  assert.throws(() => go('postcard', card));
  go('bridge');
  card.bridge = read().bridgeId;
  for (const change of [{ bridge: -1 }, { wish: 'constructor' }, { id: 'peak' }])
    assert.throws(() => go('postcard', { ...card, ...change }));
  go('postcard', card);
  assert.equal(read(1).home.bag.pearl, 1);
  assert.deepEqual(restore(read(1).home).inbox, [{ id: 'meadow', wish: 'sky' }]);
  assert.throws(() => go('postcard', card));
  assert.equal(read(1).home.bag.pearl, 1);
  assert.ok(!('inbox' in read().peer));
});

test('express orders follow travel, not wall-clock dates; parting with the last item or packing does not reset them', () => {
  const h = fresh(0);
  Object.assign(h.bag, { wood: 2, conch: 1, potato: 5, carrot: 3, opal: 2, reed: 2, pearl: 4 });
  const { go, read } = game([h]);
  assert.throws(() => go('dispatch', { day: 1 }));
  go('make', { id: 'postbox' });
  go('make', { id: 'light' });
  assert.equal(go('dispatch', { day: 1 }).bag.pearl, 2);
  go('toggle', { id: 'postbox' });
  assert.throws(() => go('dispatch', { day: 1 }, 0, 9999999));
  go('travel', { id: 'lake' });
  assert.throws(() => go('dispatch', { day: 1 }));
  assert.equal(go('dispatch', { day: 2 }).orders, 2);
  assert.equal(restore(read().home).bag.carrot, 1);
});
test('two new meals: chowder reserves pearls for actual catches, taffy only pays for return visits', () => {
  const h = fresh(0);
  Object.assign(h.bag, { corn: 4, fish: 1, honey: 1, carrot: 1, potato: 1 });
  const { go, read } = game([h]);
  for (const id of ['chowder', 'taffy']) {
    go('cook', { id });
    go('eat', { id });
  }
  const paid = go('travel', { id: 'lake' });
  assert.equal(paid.pass, 2);
  assert.equal(paid.bag.potato, 0);
  assert.equal(go('travel', { id: 'meadow' }).bag.carrot, 1);
  assert.equal(go('travel', { id: 'lake' }).pass, 0);
  const cast = go('cast');
  go('reel', {}, 0, cast.bite - 1);
  assert.equal(read().home.chowder, 3);
  const bite = go('cast').bite;
  const landed = go('reel', {}, 0, bite);
  assert.ok(landed.bag.pearl >= 1);
  assert.equal(landed.chowder, 2);
});

test('a courier can earn the crown with all six handwritten replies from a fresh garden, no trades or seeded inventory', () => {
  const { go, read } = game();
  let now = 10;
  const harvest = (slot) => go('harvest', { slot }, 0, now);
  const plant = (slot, id) => go('plant', { slot, id }, 0, now);
  const visit = (id) => go('travel', { id }, 0, now);
  const deliver = (id) => go('deliver', { id });
  const gather = () => go('gather', {}, 0, now);
  harvest(0);
  harvest(1);
  gather();
  deliver('meadow');
  plant(0, 'corn');
  plant(1, 'berry');
  plant(2, 'carrot');
  visit('lake');
  harvest(0);
  harvest(1);
  harvest(2);
  gather();
  for (let n = 0; n < 2; n++) {
    now = go('cast', {}, 0, now).bite;
    go('reel', {}, 0, now);
  }
  deliver('lake');
  plant(1, 'potato');
  visit('cove');
  harvest(1);
  gather();
  go('tame');
  deliver('cove');
  visit('grove');
  gather();
  deliver('grove');
  go('cook', { id: 'pie' });
  go('cook', { id: 'pie' });
  visit('hollow');
  gather();
  deliver('hollow');
  visit('peak');
  gather();
  go('enter');
  for (const slot of [0, 5, 1, 6, 2, 7, 3, 8, 4, 9])
    go('flip', { slot, id: read().ruin.id, turn: read().ruin.turn });
  assert.equal(read().ruin.end, 'won');
  deliver('peak');
  assert.equal(go('wear', { id: 'crown' }).hat, 'crown');
  assert.deepEqual(restore(read().home).stamps.sort(), Object.keys(places).sort());
});

test('catches and the sandbar integrate with both seats, a miss does not create a collectible', () => {
  const a = fresh(0),
    b = fresh(0);
  a.visited.push('cove');
  a.place = 'cove';
  const { go, read } = game([a, b]);
  const waiting = go('cast');
  go('reel', {}, 0, waiting.bite - 1);
  assert.deepEqual(read().home.book, a.book);
  const next = go('cast');
  const landed = go('reel', {}, 0, next.bite);
  assert.notDeepEqual(landed.book, a.book);
  assert.equal(landed.bag.fish, 1);
  assert.deepEqual(restore(landed), landed);
  assert.ok(!('book' in read(1).peer));
  assert.throws(() => restore({ ...landed, book: null }));
  go('bridge');
  go('chart');
  assert.ok(read(1).sandbar);
  assert.throws(() => go('dig', { id: -1, step: 0, slot: 0 }, 1));
  assert.equal(read(1).home.bag.pearl, 0);
});
