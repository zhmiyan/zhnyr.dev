import test from 'node:test';
import assert from 'node:assert/strict';
import { first, wear, paint, encode, decode } from '../core/studio.js';
import * as dates from '../core/date.js';

test('a date snapshots the chosen outfit and reacts to the top and its dye', () => {
  assert.equal(typeof dates.beginDate, 'function');
  const look = paint(wear(first, 'tops', 'kitty'), 'tops', 'mint');
  const run = dates.beginDate('ren', look);
  assert.equal(run.outfit, encode(look));
  assert.match(dates.line(run).text, /mint.*kitty hoodie/i);
  assert.notEqual(dates.line(dates.beginDate('leo', look)).text, dates.line(run).text);
  assert.equal(dates.beginDate('unknown',look), null);
});

function play(who, replies, look=first) {
  let date = dates.beginDate(who,look);
  const log = [];
  for(let n=0; n<40; n++) {
    const beat = dates.line(date);
    assert.ok(beat.text && beat.place && beat.speaker);
    log.push(beat.text);
    if (beat.end) return { date, beat, log };
    const step = beat.options ? replies.shift() : 'next';
    const moved = dates.advance(date,step);
    assert.notEqual(date,moved,`Bad step: ${step}, ${beat.text}`);
    date = moved;
  }
  assert.fail('date never ended');
}

test('both women recognize the heroine as a woman on their first date', () => {
  assert.deepEqual(Object.values(dates.cast).map(c=>c.name), ['Rina','Lia']);
  for (const [who,route] of Object.entries(dates.cast)) {
    let run = dates.beginDate(who,first);
    const opening = [];
    while (!dates.line(run).options && opening.length<6) {
      opening.push(dates.line(run).text);
      run = dates.advance(run,'next');
    }
    assert.match(opening.join(' '), /girl I get to take out|prettiest girl in town out/,route.name);
    assert.match(opening.join(' '), /woman/i,route.name);
  }
});

test('Rina remembers the wish, the second decision and the chosen accessory', () => {
  const playful = play('ren',['rescue','wish','stay'],wear(first,'bows','ears'));
  const quiet = play('ren',['watch','map','stay']);
  assert.match(playful.log.join(' '),/cat ears/i);
  assert.match(quiet.log.join(' '),/map/i);
  assert.notEqual(quiet.beat.end,playful.beat.end);
  assert.equal(dates.advance(quiet.date,'next'),quiet.date);
});

test('Lia remembers who took the last picture and how we signed it', () => {
  const close = play('leo',['together','confess','print']);
  const swap = play('leo',['portrait','joke','print']);
  const privateRoll = play('leo',['portrait','confess','keep']);
  assert.equal(new Set([close,swap,privateRoll].map(t=>t.beat.end)).size,3);
  assert.match(swap.log.join(' '),/portrait/i);
  assert.match(close.log.join(' '),/timer/i);
  assert.match(privateRoll.log.join(' '),/camera/i);
});

test('replay validates each choice; an interrupted date and distinct memories survive reloads', () => {
  const {date,beat} = play('leo',['portrait','confess','print']);
  const paused = {...date,path:date.path.slice(0,6)};
  const save = JSON.stringify({run:paused, endings:{[beat.end]:date,sugar:date}, screen:'date'});
  const journal = dates.readJournal(save);
  assert.deepEqual(journal.run, paused);
  assert.deepEqual(journal.endings, {[beat.end]:date});
  assert.equal(dates.readJournal('{').screen,'cover');
  for (const bad of [{...date,who:'constructor'}, {...date,path:['print']}, {...date,outfit:'bad'}, {...date,path:[...date.path,'next']}]) {
    assert.equal(dates.readJournal(JSON.stringify({run:bad,screen:'date'})).run,null);
  }
});

test('all paths reach their own route’s ending and survive the round trip', () => {
  const count = {};
  function visit(run) {
    const beat = dates.line(run);
    assert.ok(run.path.length < 32 && beat.text && !beat.text.includes('undefined'));
    const displayed = [beat.speaker,beat.text,...Object.values(beat.options || {})].join(' ');
    assert.doesNotMatch(displayed,/\b(?:he|his|him|himself|boyfriend|Ren|Leo)\b/i);
    if (beat.end) {
      assert.equal(dates.keepsakes[beat.end][0],run.who);
      count[beat.end] = (count[beat.end] || 0)+1;
      assert.deepEqual(dates.readJournal(JSON.stringify({run})).run,run);
      return;
    }
    const actions = beat.options ? Object.keys(beat.options) : ['next'];
    for (const action of actions) visit(dates.advance(run,action));
  }
  for (const who of Object.keys(dates.cast)) visit(dates.beginDate(who,wear(first,'bows',null)));
  assert.deepEqual(Object.keys(count).sort(),Object.keys(dates.keepsakes).sort());
  assert.equal(Object.values(count).reduce((a,b) => a+b),16);
});
