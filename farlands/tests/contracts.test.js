import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayer, validate } from '../core/harvest.js';
import { vale } from '../content/vale.js';
import { realm } from '../server/realm.js';

test('stations without recipe selection never echo arbitrary recipe fields to a traveler', () => {
  const room = realm(vale, { delays: () => new Map() });
  const p = createPlayer(vale, 'Finch');
  p.pos = { x: -1, z: -14 };
  const actor = room.enter('cook', p);
  assert.equal(
    room.act(actor, { type: 'use', id: 'common', action: 'rest', recipe: 'not-real', count: 99 }, 0)
      .type,
    'started',
  );
  const own = room.snapshot(actor, 0).activity;
  assert.equal(own.recipe, undefined);
  assert.equal(own.count, undefined);
});

test('bad clocks, empty cooking stations and absent dialogue are rejected at startup', () => {
  const invalid = (fn) => {
    const book = structuredClone(vale);
    fn(book);
    assert.throws(() => validate(book));
  };
  invalid((book) => (book.cycleMs = 0));
  invalid((book) => (book.stations[0].kind = 'unmapped'));
  invalid((book) => delete book.stations.find((s) => s.kind === 'keeper').dialogue);
});
