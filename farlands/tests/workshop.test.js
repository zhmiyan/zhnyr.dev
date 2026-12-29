import test from 'node:test';
import assert from 'node:assert/strict';
import { vale as b } from '../content/vale.js';
import { createPlayer, validate } from '../core/harvest.js';
import { ledgerOf } from '../core/market.js';
import * as kit from '../core/workshop.js';
const player = {
  ...createPlayer(b, 'Moss'),
  ledger: { ...ledgerOf({}), copper: 25 },
  bag: { tea: 1 },
};
const start = () => kit.plan(b, player, kit.blank(), { op: 'claim' });
const act = (a, op, cell, part = 'floor', turn = 0, dye = 'pine') =>
  kit.plan(b, a.player, a.plot, { op, cell, part, turn, dye });
test('a paid deed starts one center tile; decks share an edge and cannot be cut off from the core', () => {
  const a = start();
  assert.equal(a.player.ledger.copper, 23);
  assert.equal(a.player.ledger.revision, 1);
  assert.equal(a.plot.tiles[4].base, 'pine');
  assert.deepEqual(a.player.bag, player.bag);
  assert.ok(kit.plan(b, createPlayer(b, 'Sky'), kit.blank(), { op: 'claim' }).error);
  assert.ok(act(a, 'place', 0).error);
  assert.ok(act(a, 'remove', 4).error);
  const c = act(a, 'place', 1),
    d = act(c, 'place', 0);
  assert.equal(d.player.ledger.copper, 21);
  assert.equal(d.player.xp.construction, 10);
  assert.ok(act(d, 'remove', 1).error);
  assert.ok(!a.plot.tiles[1]);
  assert.equal(player.ledger.copper, 25);
});
test('walls turn along supported outer edges, packing never pays twice and the center lane stays open', () => {
  const a = start();
  assert.ok(act(a, 'place', 0, 'wall').error);
  const left = act(a, 'place', 3),
    corner = act(left, 'place', 0);
  const first = act(corner, 'place', 0, 'wall');
  assert.equal(first.cost, 1);
  assert.equal(first.xp, 5);
  assert.ok(act(first, 'style', 0, 'wall', 1).error);
  const turned = act(first, 'style', 0, 'wall', 3, 'lake');
  assert.equal(turned.plot.tiles[0].piece.turn, 3);
  assert.equal(turned.plot.tiles[0].piece.dye, 'lake');
  assert.ok(act(turned, 'place', 4, 'stove').error);
  const pack = act(turned, 'remove', 0);
  assert.equal(pack.player.kit.wall, 1);
  assert.equal(pack.plot.tiles[0].piece, undefined);
  const again = act(pack, 'place', 0, 'wall');
  assert.equal(again.cost, 0);
  assert.equal(again.xp, 0);
  assert.equal(again.player.xp.construction, first.player.xp.construction);
  assert.ok(act(again, 'place', 0, 'bench').error);
  const free = act(again, 'release');
  assert.equal(free.player.kit.floor, 2);
  assert.equal(free.player.kit.wall, 1);
  assert.equal(free.plot.name, '');
  assert.equal(free.plot.tiles.length, 0);
  for (const k of [-1, 9, '0', null, [], 0.5]) assert.ok(act(a, 'place', k).error);
  for (const k of ['toString', '__proto__', 'constructor', {}, null])
    assert.ok(act(left, 'place', 3, k).error);
});
import { dress, current } from '../core/threads.js';
import { fabric, tailor } from '../client/tailor.js';
test('construction two unlocks a real tool apron; restyling and unpacking never farm progress', () => {
  const wear = (p) => dress(b, p, { name: p.name, look: { ...current(b, p), cut: 'wright' } });
  const a = act(start(), 'place', 3),
    c = act(a, 'place', 3, 'stove');
  assert.ok(wear(c.player).error);
  const d = act(c, 'place', 1);
  assert.equal(wear(d.player).player.look.cut, 'wright');
  assert.match(d.receipt, /Carpenter/);
  const parts = (cut) => {
    const list = [],
      look = { ...current(b, d.player), cut };
    tailor(
      {
        add(...args) {
          list.push(args);
          return this;
        },
      },
      look,
      fabric(b, look),
    );
    return list;
  };
  assert.notDeepEqual(parts('wright'), parts('apron'));
  assert.ok(parts('wright').length > parts('apron').length);
});
