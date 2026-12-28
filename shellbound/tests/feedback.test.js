import test from 'node:test';
import assert from 'node:assert/strict';
import * as sound from '../client/sound.js';
import * as workshop from '../core/workshop.js';
import { fresh } from '../core/save.js';
import { spots } from '../content/lantern.js';
import { plans } from '../content/world.js';

test('peer updates and switching seats cannot replay solved-board sounds', () => {
  assert.equal(typeof sound.boardChanged, 'function');
  for (const key of ['walk', 'flight', 'oven']) {
    const previous = { id: 12, path: [3, 4], rows: [{}], turn: 3, end: 'won', owner: 1 };
    const seatChange = { ...structuredClone(previous), owner: 0, turn: 4 };
    assert.equal(sound.boardChanged(key, previous, seatChange), false);
    assert.equal(
      sound.boardChanged(key, { ...previous, end: null, path: [3], rows: [] }, previous),
      true,
    );
    assert.equal(sound.boardChanged(key, previous, structuredClone(previous)), false);
  }
});

test('a full workshop offers Pack, never a Display action the engine must refuse', () => {
  assert.equal(typeof workshop.canToggle, 'function');
  const h = fresh(1),
    ids = Object.keys(plans);
  h.built = ids;
  for (const [i, spot] of Object.keys(spots).entries()) {
    h.shown.push(ids[i]);
    h.positions[ids[i]] = spot;
  }
  const stored = ids.at(-1);
  h.positions[stored] = 'porch';
  assert.equal(workshop.canToggle(h, stored), false);
  assert.throws(() => workshop.workshop.toggle(h, { id: stored }));
  assert.equal(workshop.canToggle(h, ids[0]), true);
  workshop.workshop.toggle(h, { id: ids[0] });
  assert.equal(workshop.canToggle(h, stored), true);
  workshop.workshop.toggle(h, { id: stored });
  assert.ok(h.shown.includes(stored));
});
