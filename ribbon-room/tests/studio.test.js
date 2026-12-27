import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as studio from '../core/studio.js';

test('a new top leaves the rest of the outfit and the previous snapshot intact', () => {
  assert.equal(typeof studio.wear, 'function');
  const start = studio.first;
  const next = studio.wear(start, 'tops', 'kitty');
  assert.notEqual(start.tops, next.tops);
  assert.deepEqual(next, { ...start, tops:'kitty' });
  assert.equal(studio.wear(next, 'tops', null), next);
});
test('dyes belong to one piece; locked racks and skin survive a shuffle', () => {
  const dyed = studio.paint(studio.first, 'tops', 'mint');
  const look = studio.paint(dyed, 'tone', 'cocoa');
  assert.equal(look.tone, 'cocoa');
  assert.equal(studio.wear(look, 'tops', 'kitty').dye.tops, undefined);
  const roll = studio.shuffle(look, ['tops'], () => 0.62);
  assert.deepEqual([roll.tops,roll.dye.tops,roll.tone], ['knit','mint','cocoa']);
  assert.notEqual(roll.bottoms, look.bottoms);
  assert.equal(studio.wear(roll,'pals',null).pals,null);
  assert.equal(studio.paint(look,'pals','mint'), look);
});

test('styling earns one stamp per completed card, only when every clue fits', () => {
  const card = studio.cards[0];
  const progress = studio.checks(card, studio.first);
  assert.equal(progress.length, 3);
  assert.ok(progress.includes(false));
  assert.deepEqual(studio.claim({},card,studio.first), {});
  const look = { ...studio.first, scenes:'picnic', tops:'daisy', pals:'bun' };
  assert.ok(studio.checks(card,look).every(Boolean));
  const stamps = studio.claim({},card,look);
  assert.equal(stamps[card.id].pals,'bun');
  assert.equal(studio.claim(stamps,card,look), stamps);
});

test('share codes round trip optional items, skin and dyes, never accepting unknown clothes', () => {
  const look = studio.paint({...studio.first,bows:null,tone:'tan'},'shoes','sky');
  const code = studio.encode(look);
  assert.deepEqual(studio.decode(code),look);
  assert.equal(studio.decode(code.replace('knit','bad')),null);
  assert.equal(studio.decode(''),null);
  assert.equal(studio.decode(code.replace('sky','toString')),null);
  for (const card of studio.cards) assert.ok(studio.decode(studio.encode({...studio.first,...card.needs})));
});

test('the book deduplicates looks and recovers from missing or corrupt saves', () => {
  const data = studio.restore('bad');
  assert.deepEqual(data.book,[]);
  assert.equal(data.look,studio.first);
  const alt = studio.wear(data.look,'scenes','sea');
  const book = studio.saveLook(studio.saveLook([],alt),alt);
  assert.equal(book.length,1);
  const bad = { ...data, look:alt, book:[...book,{}], stamps:{kitten:alt}, locks:['hair','unknown'] };
  const got = studio.restore(studio.serialize(bad));
  assert.deepEqual(got.look,alt);
  assert.deepEqual(got.book,[alt]);
  assert.deepEqual(got.stamps,{});
  assert.deepEqual(got.locks,['hair']);
});

test('every card can be solved using the wardrobe, stamped and restored', () => {
  const s = studio.restore(null);
  for (const card of studio.cards) {
    const look = Object.entries(card.needs).reduce((l,[k,id]) => studio.wear(l,k,id),s.look);
    s.stamps = studio.claim(s.stamps,card,look);
    assert.deepEqual(s.stamps[card.id],look);
  }
  assert.equal(Object.keys(s.stamps).length,studio.cards.length);
  assert.deepEqual(studio.restore(studio.serialize(s)).stamps, s.stamps);
});
