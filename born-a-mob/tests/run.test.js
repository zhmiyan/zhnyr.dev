import test from 'node:test';
import assert from 'node:assert/strict';
import * as game from '../core/run.js';

const { createRun, step, choose, waves } = game;
const dt = 1 / 60;
const copy = s => JSON.parse(JSON.stringify(s));
const distance = (a, b = { x: 0, z: 0 }) => Math.hypot(a.x - b.x, a.z - b.z);

function finite(o, keys) {
  for (const key of keys.split(' ')) assert.ok(Number.isFinite(o[key]), key);
}

test('a seeded run opens on the first of six incursions with a live party and reserves', () => {
  const s = createRun();
  assert.deepEqual(s, createRun({ seed: 1, hard: false }));
  assert.deepEqual(s, copy(s));
  assert.notDeepEqual(s.enemies, createRun({ seed: 2 }).enemies);
  assert.equal(new Set(waves.map(w => w.name)).size, 6);
  assert.equal(s.phase, 'fight');
  assert.equal(s.wave, 1);
  assert.equal(s.player.id, 0);
  assert.equal(s.player.form, 'bud');
  assert.equal(s.player.level, 1);
  assert.equal(s.player.hp, s.player.maxHp);
  assert.equal(s.multi, 1);
  finite(s, 'time score kills combo multi bestCombo remaining');
  finite(s.player, 'x z vx vz r hp maxHp dashCd dashMax slamCd slamMax invuln dashing');
  assert.ok(s.enemies.length > 0 && s.remaining > s.enemies.length);
  for (const e of s.enemies) {
    finite(e, 'id x z vx vz r hp maxHp wind windMax tx tz range');
    assert.ok(distance(e) + e.r <= 10 && distance(e, s.player) > 4);
  }
  for (const key of ['allies', 'choices', 'shots', 'events', 'drops']) assert.deepEqual(s[key], []);
});

function ticks(s, n, input = {}) {
  for (let i = 0; i < n; i++) step(s, input, dt);
}

test('analog movement starts instantly, respects magnitude and stops at the circular wall', () => {
  const s = createRun();
  const p = s.player;
  step(s, { x: 0.5 }, dt);
  const half = p.x;
  assert.ok(half > 0);
  step(s, { x: 1, z: 1 }, dt);
  assert.ok(Math.abs(Math.hypot(p.x - half, p.z) - 2 * half) < 1e-8);
  ticks(s, 120, { x: 1, z: 1 });
  assert.ok(Math.abs(distance(p) + p.r - 10) < 1e-8);
  step(s, {}, dt);
  assert.equal(Math.hypot(p.vx, p.vz), 0);
  assert.ok(Math.abs(s.time - 123 * dt) < 1e-8);
});

function until(s, condition, frames = 600, input = {}) {
  for (let i = 0; i < frames && !condition(); i++) step(s, input, dt);
  assert.ok(condition(), `expected ${condition} by ${s.time.toFixed(2)}s`);
}

const event = (s, type) => s.events.find(e => e.type === type);

test('auto-spit sends real projectiles at the closest invader and pays one bounty on death', () => {
  const s = createRun();
  const [target] = s.enemies;
  const count = s.remaining;
  s.enemies.reverse();
  until(s, () => event(s, 'shot'), 30);
  const shot = s.shots[0];
  assert.equal(shot.bad, false);
  finite(shot, 'id x z vx vz r');
  assert.ok(distance(shot, target) < distance(s.player, target));
  until(s, () => event(s, 'hit'), 30);
  assert.equal(event(s, 'hit').target, target.id);
  assert.equal(event(s, 'hit').damage, target.maxHp - target.hp);
  assert.ok(!s.shots.includes(shot));
  until(s, () => event(s, 'kill'), 160);
  assert.equal(event(s, 'kill').target, target.id);
  assert.ok(!s.enemies.includes(target));
  assert.equal(s.remaining, count - 1);
  assert.ok(s.score > 0);
  assert.equal(s.kills, 1);
  step(s, {}, dt);
  assert.ok(!event(s, 'kill'));
});

test('a squire locks a visible strike; sidestepping beats it, staying costs HP once', () => {
  const s = createRun();
  const p = s.player;
  p.spitCd = 10;
  until(s, () => s.enemies.some(e => e.wind > 0), 200);
  const e = s.enemies.find(e => e.wind > 0);
  assert.equal(e.wind, e.windMax);
  assert.ok(e.wind > 0.5 && distance({ x: e.tx, z: e.tz }, p) < e.range);
  const dodge = copy(s);
  ticks(s, Math.ceil(e.wind / dt) + 1);
  assert.ok(p.hp < p.maxHp && p.invuln > 0);
  assert.equal(e.wind, 0);
  ticks(dodge, Math.ceil(e.windMax / dt) + 1, { x: 1 });
  assert.equal(dodge.player.hp, p.maxHp);
  const hp = p.hp;
  ticks(s, 20);
  assert.equal(p.hp, hp);
});

test('reserves arrive even if the opening squad lives; an archer fires along its tell', () => {
  const s = createRun();
  s.player.spitCd = 20;
  const archer = () => s.enemies.find(e => e.kind === 'archer');
  until(s, () => archer()?.wind > 0, 480);
  const e = archer();
  const { tx, tz } = e;
  assert.equal(s.kills, 0);
  until(s, () => s.shots.some(b => b.source === e.id), 60, { x: 1 });
  const b = s.shots.find(b => b.source === e.id);
  assert.equal(b.bad, true);
  assert.ok(Math.abs((tz - e.z) * b.vx - (tx - e.x) * b.vz) < 1e-6);
  assert.equal(e.wind, 0);
});

test('idle play loses without input; a terminal step cannot award anything or replay events', () => {
  for (const seed of [0, 1, 75]) {
    const s = createRun({ seed });
    until(s, () => s.phase !== 'fight', 60 * 30);
    assert.equal(s.phase, 'lost');
    assert.equal(s.player.hp, 0);
    assert.ok(s.remaining > 0);
    assert.ok(event(s, 'hurt').damage > 0);
    assert.ok(event(s, 'lose'));
    const end = copy(s);
    ticks(s, 60, { z: 1, slam: true, dash: true });
    assert.deepEqual(s, { ...end, events: [] });
  }
});

test('dash follows input, or lunges toward the nearest enemy once without a stick', () => {
  const s = createRun();
  const steering = copy(s);
  step(steering, { dash: true, x: -0.1 }, dt);
  assert.ok(steering.player.x < 0 && Math.abs(steering.player.z) < 1e-6);
  const p = s.player;
  const [e] = s.enemies;
  Object.assign(e, { x: 2, z: 0 });
  step(s, { dash: true }, dt);
  assert.ok(event(s, 'dash') && p.invuln > 0 && p.dashing > 0);
  let hits = 0;
  while (p.dashing && s.time < 1) {
    step(s, { x: -1, dash: true }, dt);
    assert.ok(!event(s, 'dash'));
    if (event(s, 'hit')) hits++;
  }
  assert.equal(hits, 1);
  assert.ok(p.x > 3.5 && Math.abs(p.z) < 1e-6 && e.hp < e.maxHp);
  assert.ok(p.dashCd > 0 && p.dashCd < p.dashMax);
});

test('slam hits a close group, not distant foes, and can be queued to land after a dash', () => {
  const s = createRun();
  const [a, b, c] = s.enemies;
  Object.assign(a, { x: 2, z: 0 });
  Object.assign(b, { x: 0, z: 1 });
  const chained = copy(s);
  step(s, { slam: true }, dt);
  assert.ok(event(s, 'slam')?.range >= 2);
  assert.ok(a.hp < a.maxHp && b.hp < b.maxHp && c.hp === c.maxHp);
  assert.equal(s.player.slamCd, s.player.slamMax);
  step(s, { slam: true }, dt);
  assert.ok(!event(s, 'slam'));
  step(chained, { x: 1, dash: true, slam: true }, dt);
  assert.ok(!event(chained, 'slam'));
  until(chained, () => event(chained, 'slam'), 20);
  assert.ok(event(chained, 'slam').x > 3.5);
  assert.equal(event(chained, 'kill').target, a.id);
});

test('a last-instant escape refreshes and powers the landing slam, not an early dash', () => {
  const s = createRun();
  s.player.spitCd = 10;
  s.player.slamCd = 3;
  until(s, () => s.enemies[0].wind > 0);
  const early = copy(s);
  step(early, { dash: true }, dt);
  assert.ok(!event(early, 'perfect') && early.player.slamCd > 0);
  until(s, () => s.enemies[0].wind < 0.2);
  step(s, { dash: true, slam: true }, dt);
  assert.ok(event(s, 'perfect') && !s.player.slamCd && s.score > 0);
  until(s, () => event(s, 'slam'), 15);
  assert.ok(event(s, 'slam').boosted);
  assert.equal(s.player.hp, s.player.maxHp);
});

test('dashing through arrows grants at most one perfect, while slam clears only nearby arrows', () => {
  const s = createRun();
  s.player.spitCd = 10;
  until(s, () => s.shots.some(b => b.bad), 400);
  const b = s.shots.find(b => b.bad);
  Object.assign(b, { x: 1, z: 0, vx: -9, vz: 0 });
  s.shots.push({ ...b, id: s.nextId++ });
  const other = copy(s);
  step(s, { dash: true, x: 1 }, dt);
  assert.equal(s.events.filter(e => e.type === 'perfect').length, 1);
  assert.ok(!s.shots.length);
  other.shots[1].x = 6;
  step(other, { slam: true }, dt);
  assert.equal(other.shots.length, 1);
  assert.ok(other.shots[0].x > 5);
});

test('burst kills build a multiplier; a quiet stretch or a hit breaks the chain, not the record', () => {
  const s = createRun();
  for (const [i, e] of s.enemies.entries()) Object.assign(e, { x: 2, z: i - 1, hp: 1 });
  step(s, { slam: true }, dt);
  assert.equal(s.combo, 3);
  assert.equal(s.bestCombo, 3);
  assert.ok(s.multi > 1);
  const points = s.events.filter(e => e.type === 'kill').map(e => e.score);
  assert.ok(points[2] > points[0]);
  const interrupted = copy(s);
  Object.assign(interrupted.enemies[0], { tx: 0, tz: 0, wind: dt });
  step(interrupted, {}, dt);
  assert.equal(interrupted.combo, 0);
  assert.equal(interrupted.multi, 1);
  s.player.spitCd = 6;
  s.player.invuln = 6;
  ticks(s, 300);
  assert.equal(s.combo, 0);
  assert.equal(s.bestCombo, 3);
});

test('chasing loot buys cooldown time and a fifth bounty restores health without overheal', () => {
  const s = createRun();
  Object.assign(s.player, { hp: 97, dashCd: 1 });
  s.kills = 3;
  Object.assign(s.enemies[0], { x: 2.8, z: 0, hp: 1 });
  Object.assign(s.enemies[1], { x: 2.8, z: 0.5, hp: 1 });
  step(s, { slam: true }, dt);
  assert.deepEqual(s.drops.map(d => d.kind), ['gold', 'heart']);
  const score = s.score;
  const drops = s.drops.slice();
  const pickups = [];
  for (let i = 0; i < 30; i++) {
    step(s, { x: 1 }, dt);
    pickups.push(...s.events.filter(e => e.type === 'pickup'));
  }
  assert.equal(s.drops.length, 0);
  assert.deepEqual(pickups.map(e => e.id).sort(), drops.map(d => d.id).sort());
  assert.ok(s.player.dashCd < 0.4 && s.score > score);
  assert.equal(s.player.hp, s.player.maxHp);
});

// Only public controls: trace a wide circle and tap each action on a fixed beat.
function pedals(i) {
  const angle = i * dt * 0.91;
  return { x: Math.cos(angle), z: Math.sin(angle), dash: i % 133 === 90, slam: i % 181 === 102 };
}

function playWave(s, controller = pedals, inspect = () => {}) {
  for (let i = 0; i < 60 * 120 && s.phase === 'fight'; i++) {
    step(s, controller(i), dt);
    inspect(s);
  }
  assert.notEqual(s.phase, 'fight', `timed out in wave ${s.wave}`);
}

test('the first clear pauses on a JSON-safe recruit decision; invalid ids cannot skip it', () => {
  const s = createRun();
  playWave(s);
  assert.equal(s.phase, 'choice');
  assert.equal(s.remaining, 0);
  assert.equal(s.kills, waves[0].packs.flat().length);
  assert.deepEqual(s.choices.map(c => c.id), ['bat', 'mushroom', 'wisp']);
  assert.ok(s.choices.every(c => c.title && c.desc));
  const checkpoint = copy(s);
  step(s, { x: 1 }, dt);
  choose(s, 'ember');
  assert.deepEqual(s, { ...checkpoint, events: [] });
  choose(s, 'bat');
  choose(checkpoint, 'bat');
  assert.deepEqual(s, checkpoint);
  assert.equal(s.phase, 'fight');
  assert.equal(s.wave, 2);
  assert.equal(s.player.level, 2);
  assert.equal(s.allies[0].kind, 'bat');
  assert.ok(s.enemies.length && !s.shots.length && !s.drops.length && !s.choices.length);
  assert.ok(event(s, 'evolve'));
  choose(s, 'bat');
  assert.deepEqual(s, { ...checkpoint, events: [] });
});

function afterPicks(...picks) {
  const s = createRun();
  for (const id of picks) {
    playWave(s);
    assert.equal(s.phase, 'choice', `lost before ${id} in wave ${s.wave}`);
    assert.ok(choose(s, id), `missing ${id}`);
  }
  return s;
}

test('three recruits fight differently: pursuit, a healing cloud and an orbital screen', () => {
  const bat = afterPicks('bat');
  const [a] = bat.allies;
  const origin = copy(a);
  until(bat, () => bat.events.some(e => e.type === 'hit' && e.source === a.id), 150);
  assert.ok(distance(origin, a) > 2);
  const cap = afterPicks('mushroom');
  cap.player.hp -= 20;
  cap.player.invuln = 7;
  const hp = cap.player.hp;
  let puff = false;
  for (let i = 0; i < 365; i++) {
    step(cap, {}, dt);
    if (cap.events.some(e => e.type === 'hit' && e.source === cap.allies[0].id)) puff = true;
  }
  assert.ok(puff);
  assert.equal(cap.player.hp, hp + 8);
  const wisp = afterPicks('wisp');
  const [orb] = wisp.allies;
  until(wisp, () => wisp.shots.some(b => b.source === orb.id), 120);
  until(wisp, () => wisp.shots.some(b => b.bad), 150);
  const arrow = wisp.shots.find(b => b.bad);
  Object.assign(arrow, { x: orb.x, z: orb.z });
  step(wisp, {}, dt);
  assert.ok(!wisp.shots.includes(arrow));
  assert.ok(distance(orb, wisp.player) > 1);
});

test('the same aimed spit splashes to the side, chills for a shatter or pierces a row', () => {
  for (const id of ['ember', 'frost', 'thorn']) {
    const s = afterPicks('bat', id);
    const p = s.player;
    assert.equal(p.form, id);
    assert.equal(p.element, id);
    assert.ok(p.r > 0.6);
    assert.equal(s.allies.length, 1);
    const [front, side, rear] = s.enemies;
    for (const [i, e] of [front, side, rear].entries()) {
      Object.assign(e, { x: i === 2 ? 3.6 : 2, z: i === 1 ? 1.5 : 0, hp: 100, maxHp: 100,
        wind: 0.9, tx: 0, tz: 0 });
    }
    s.allies[0].cool = 2;
    ticks(s, 28);
    assert.ok(front.hp < 100);
    assert.equal(side.hp < 100, id === 'ember');
    assert.equal(rear.hp < 100, id !== 'frost');
    if (id === 'frost') {
      assert.ok(front.chill > 0);
      const before = front.hp;
      step(s, { slam: true }, dt);
      assert.ok(before - front.hp > 100 - side.hp && !front.chill);
    }
  }
});

test('a thorn dash fires a fan as the mages call down delayed blasts on locked ground', () => {
  const s = afterPicks('wisp', 'thorn');
  const mage = s.enemies.find(e => e.kind === 'mage');
  until(s, () => mage.wind > 0, 180);
  const at = { x: mage.tx, z: mage.tz };
  assert.ok(distance(at, s.player) < mage.range);
  step(s, { dash: true, z: 1 }, dt);
  assert.ok(s.shots.filter(b => b.skill === 'thorn').length >= 3);
  const impact = () => s.events.find(e => e.type === 'strike' && e.source === mage.id);
  until(s, impact, 90, { z: 1 });
  assert.equal(distance(at, impact()), 0);
  assert.ok(impact().range > 2);
  assert.equal(s.player.hp, s.player.maxHp);
});

test('a forge reward changes how you fight the charging knights, not your form or crew', () => {
  const cleared = afterPicks('bat', 'ember');
  playWave(cleared);
  assert.equal(cleared.phase, 'choice');
  assert.deepEqual(cleared.choices.map(c => c.id), ['fork', 'spring', 'quake']);
  for (const id of ['fork', 'spring', 'quake']) {
    const s = copy(cleared);
    assert.ok(choose(s, id));
    assert.equal(s.player.form, 'ember');
    assert.equal(s.allies.length, 1);
    const k = s.enemies.find(e => e.kind === 'knight');
    until(s, () => s.shots.length, 25);
    assert.equal(s.shots.filter(b => b.skill === 'spit').length, id === 'fork' ? 3 : 1);
    assert.equal(s.player.dashMax < cleared.player.dashMax, id === 'spring');
    assert.equal(s.player.slamMax < cleared.player.slamMax, id === 'quake');
    until(s, () => k.wind > 0, 180);
    const gap = distance(k, s.player);
    assert.ok(gap > 3);
    until(s, () => k.wind === 0, 60);
    assert.ok(distance(k, s.player) < 1.5 && event(s, 'strike'));
  }
});

test('after Iron March recruit only new friends or strengthen the original one', () => {
  const s = afterPicks('mushroom', 'frost', 'quake');
  playWave(s);
  assert.equal(s.phase, 'choice');
  assert.deepEqual(s.choices.map(c => c.id), ['bat', 'wisp', 'bond']);
  const pack = copy(s);
  const partner = s.allies[0].id;
  assert.ok(choose(pack, 'wisp'));
  assert.deepEqual(pack.allies.map(a => a.kind), ['mushroom', 'wisp']);
  assert.ok(choose(s, 'bond'));
  assert.deepEqual(s.allies.map(a => a.id), [partner]);
  assert.equal(s.allies[0].bonded, true);
  assert.ok(s.allies[0].healCd < pack.allies[0].healCd);
});

test('a crown keeps your element and grants a boss volley with a choice of three powers', () => {
  const cleared = afterPicks('bat', 'ember', 'fork', 'wisp');
  playWave(cleared);
  assert.equal(cleared.phase, 'choice');
  assert.deepEqual(cleared.choices.map(c => c.id), ['fury', 'feast', 'fortress']);
  for (const { id } of cleared.choices) {
    const s = copy(cleared);
    assert.ok(choose(s, id));
    assert.equal(s.wave, 6);
    const p = s.player;
    assert.equal(p.form, 'crown');
    assert.equal(p.element, 'ember');
    assert.ok(p.r > cleared.player.r);
    assert.equal(p.maxHp > cleared.player.maxHp + 10, id === 'fortress');
    p.hp -= 10;
    s.drops.push({ id: s.nextId++, kind: 'gold', x: 5, z: 0, life: 5 });
    step(s, { slam: true }, dt);
    assert.ok(s.shots.filter(b => !b.bad && b.skill === 'crown').length >= 8);
    ticks(s, 30);
    assert.equal(!s.drops.length, id === 'feast');
    const spit = s.shots.find(b => b.skill === 'spit');
    assert.equal(spit.damage > 15, id === 'fury');
  }
});

test('inputs alone finish six incursions, surviving the Champion and every JSON checkpoint', () => {
  const s = createRun({ seed: 1 });
  const picks = ['bat', 'ember', 'fork', 'wisp', 'fury'];
  const kinds = new Set();
  let volleys = 0;
  let count = 0;
  for (const [index, wave] of waves.entries()) {
    const save = copy(s);
    assert.equal(s.wave, index + 1);
    assert.equal(s.remaining, wave.packs.flat().length);
    count += s.remaining;
    playWave(s, pedals, run => {
      assert.equal(run.remaining, count - run.kills);
      for (const e of run.enemies) kinds.add(e.kind);
      for (const e of run.events) {
        finite(e, 'x z power');
        assert.ok(e.power >= 0.4 && e.power <= 2);
        if (e.type === 'shot' && e.bad && e.skill === 'sunburst') volleys++;
      }
      const all = [run.player, ...run.allies, ...run.enemies, ...run.shots, ...run.drops];
      assert.equal(new Set(all.map(a => a.id)).size, all.length);
      for (const a of all) assert.ok(distance(a) <= 10.4 + 1e-8);
    });
    playWave(save);
    assert.deepEqual(save, s);
    assert.equal(s.kills, count);
    if (picks[index]) {
      const choice = copy(s);
      choose(s, picks[index]);
      choose(choice, picks[index]);
      assert.deepEqual(choice, s);
    }
  }
  assert.deepEqual(kinds, new Set(['squire', 'archer', 'mage', 'knight', 'champion']));
  assert.ok(volleys > 4);
  assert.equal(s.phase, 'won');
  assert.ok(event(s, 'win') && s.player.hp > 0);
  const end = copy(s);
  step(s, { dash: true }, dt);
  assert.deepEqual(s, { ...end, events: [] });
});

test('hard pressures a circling spit-only build but leaves a reproducible route with skills', () => {
  const normal = createRun().enemies[0];
  const picks = ['bat', 'ember', 'fork', 'wisp', 'fury'];
  const moving = i => ({ ...pedals(i), dash: false, slam: false });
  const active = i => ({ ...pedals(i), dash: i % 23 === 0, slam: i % 21 === 0 });
  for (const input of [moving, active]) {
    const s = createRun({ hard: true });
    assert.ok(s.enemies[0].hp > normal.hp && s.enemies[0].windMax < normal.windMax);
    for (const id of [...picks, null]) {
      playWave(s, input);
      if (s.phase !== 'choice') break;
      choose(s, id);
    }
    assert.equal(s.phase, input === moving ? 'lost' : 'won');
  }
});

test('crowding does not hide two attackers inside the same silhouette or displace a tell', () => {
  const s = createRun();
  const [a, b] = s.enemies;
  Object.assign(a, { x: 2, z: 0, wind: 0.6, tx: 0, tz: 0 });
  Object.assign(b, { x: 2, z: 0.01 });
  ticks(s, 8);
  assert.ok(distance(a, b) > 0.85 * (a.r + b.r));
  assert.deepEqual([a.x, a.z, a.tx, a.tz], [2, 0, 0, 0]);
});

test('a fatal projectile wins the race with a heart entering pickup range on the same tick', () => {
  const s = createRun();
  until(s, () => s.shots.some(b => b.bad), 480);
  Object.assign(s.player, { invuln: 0, hp: 1 });
  Object.assign(s.shots.find(b => b.bad), { x: 0, z: 0 });
  s.drops.push({ id: s.nextId++, kind: 'heart', x: 0, z: 0, life: 5 });
  step(s, {}, dt);
  assert.ok(event(s, 'hurt'));
  assert.equal(s.phase, 'lost');
  assert.ok(!event(s, 'pickup'));
});

test('Crossfire leads a moving target before locking, rather than tracking through its tell', () => {
  const s = afterPicks('bat');
  const archer = s.enemies.find(e => e.kind === 'archer');
  until(s, () => archer.wind > 0, 110, { x: 0.7 });
  assert.ok(archer.tx > s.player.x + 1);
  const lock = [archer.tx, archer.tz];
  ticks(s, 15, { x: -1 });
  assert.deepEqual([archer.tx, archer.tz], lock);
});

test('arrow parry can refresh a queued slam even if it was cooling when the dash started', () => {
  const s = createRun();
  until(s, () => s.shots.some(b => b.bad), 480);
  Object.assign(s.shots.find(b => b.bad), { x: 2, z: 0, vx: -9, vz: 0 });
  s.player.slamCd = 2;
  step(s, { dash: true, x: 1, slam: true }, dt);
  until(s, () => event(s, 'perfect'), 8);
  until(s, () => event(s, 'slam'), 15);
  assert.equal(event(s, 'slam').boosted, true);
});
