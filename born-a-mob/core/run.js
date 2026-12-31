import { shielded, breakSeals, doubleTick } from './wanted.js';
import { heroes, waves, offers } from './content.js';
export { waves };

const TAU = 2 * Math.PI;
const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);

// The cursor, next id and squad index belong to the checkpoint, not the module.
function random(s) {
  s.rng = (Math.imul(1664525, s.rng) + 1013904223) >>> 0;
  return s.rng / 4294967296;
}

function spawn(s) {
  const pack = waves[s.wave - 1].packs[s.pack++];
  s.spawnCd = s.hard ? 3.6 : 4.1;
  const heading = TAU * random(s);
  for (const [i, kind] of pack.entries()) {
    const spec = heroes[kind];
    const angle = heading + TAU * (i + 0.24 * random(s)) / pack.length;
    const radius = s.wave === 1 && s.pack === 1 ? 5.2 + i * 1.35 : 8.9;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const hp = s.hard ? Math.ceil(spec.hp * 1.2) : spec.hp;
    // Keep a longer tell on predictive casts, even in hard mode.
    const windMax = spec.wind * (s.hard ? (kind === 'mage' ? 0.94 : 0.88) : 1);
    s.enemies.push({
      id: s.nextId++, kind, x, z, vx: 0, vz: 0, r: spec.r,
      hp, maxHp: hp, tx: x, tz: z,
      cool: 0.35, chill: 0, wind: 0, windMax, range: spec.range,
    });
  }
}

function begin(s) {
  Object.assign(s.player, {
    x: 0, z: 0, vx: 0, vz: 0, dashing: 0, invuln: 0, queued: false,
    dashCd: 0, slamCd: 0, boost: 0, spitCd: 0.2, touched: [], parried: false,
  });
  for (const [i, a] of s.allies.entries()) {
    Object.assign(a, { x: i ? 1.5 : -1.5, z: 0, vx: 0, vz: 0, cool: 0.4, healCd: 6 * recovery(a) });
  }
  s.phase = 'fight';
  s.pack = 0;
  s.enemies = [];
  s.shots = [];
  s.drops = [];
  s.choices = [];
  s.remaining = waves[s.wave - 1].packs.flat().length;
  chain(s, 0);
  spawn(s);
}

export function createRun({ seed = 1, hard = false } = {}) {
  const s = {
    seed, rng: seed >>> 0, hard, nextId: 1, wave: 1,
    time: 0, score: 0, kills: 0, bestCombo: 0,
    player: {
      id: 0, r: 0.6, hp: 100, maxHp: 100, level: 1,
      form: 'bud', element: null, perk: null, crown: null,
      dashMax: 1.65, slamMax: 3.8,
    },
    allies: [], events: [],
  };
  begin(s);
  return s;
}

function emit(s, type, at, power, data = {}) {
  s.events.push({ type, x: at.x, z: at.z, power, ...data });
}

function closest(s, from) {
  let target;
  let best = Infinity;
  for (const e of s.enemies) {
    const d = distance(e, from);
    if (e.hp > 0 && !shielded(s,e) && d < best && (!s.land || (e.alert && d < 13))) {
      best = d;
      target = e;
    }
  }
  return target;
}

const tick = (t, dt) => Math.max(0, t - dt);
const bearing = (from, to) => Math.atan2(to.z - from.z, to.x - from.x);

function confine(a) {
  if (a.outside) return; // The valley resolves its own edges after movement.
  const d = Math.hypot(a.x, a.z);
  if (d > 10 - a.r) {
    const scale = (10 - a.r) / d;
    a.x *= scale;
    a.z *= scale;
  }
}

function travel(a, dt) {
  a.x += a.vx * dt;
  a.z += a.vz * dt;
  confine(a);
}

function perfect(s, source) {
  const p = s.player;
  if (p.parried) return;
  p.parried = true;
  p.boost = 1.5;
  p.slamCd = 0;
  const score = Math.round(120 * s.multi);
  s.score += score;
  emit(s, 'perfect', p, 1.5, { source, score });
}

function dash(s, x, z) {
  const p = s.player;
  const target = closest(s, p);
  const angle = x || z || !target ? Math.atan2(z, x) : bearing(p, target);
  p.vx = Math.cos(angle) * 24;
  p.vz = Math.sin(angle) * 24;
  p.dashing = 0.18;
  p.invuln = Math.max(p.invuln, 0.3);
  p.dashCd = p.dashMax;
  p.touched = [];
  p.parried = false;
  emit(s, 'dash', p, 1, { vx: p.vx, vz: p.vz });
  const danger = s.enemies.find(e => e.kind !== 'archer' && e.wind > 0 && e.wind <= 0.3 &&
    Math.hypot(p.x - e.tx, p.z - e.tz) <= e.range);
  if (danger) perfect(s, danger.id);
  if (p.element === 'thorn') {
    for (const arc of [-0.45, 0, 0.45]) shoot(s, p, angle + arc, 'thorn', 10, 15, 0.2);
  }
}

function move(s, { x = 0, z = 0, dash: pressed }, dt) {
  const p = s.player;
  p.invuln = tick(p.invuln, dt);
  p.boost = tick(p.boost, dt);
  p.dashCd = tick(p.dashCd, dt);
  if (pressed && !p.dashCd) dash(s, x, z);
  if (p.dashing) {
    travel(p, Math.min(p.dashing, dt));
    p.dashing = tick(p.dashing, dt);
    for (const e of s.enemies) {
      if (distance(e, p) > p.r + e.r || p.touched.includes(e.id)) continue;
      p.touched.push(e.id);
      hit(s, e, p.perk === 'spring' ? 30 : 18, 'dash', p.id);
    }
    return;
  }
  const speed = 5.6 / Math.max(1, Math.hypot(x, z));
  p.vx = x * speed;
  p.vz = z * speed;
  travel(p, dt);
}

function slam(s, pressed, dt) {
  const p = s.player;
  p.slamCd = tick(p.slamCd, dt);
  // A parry mid-dash can ready an otherwise unavailable landing slam.
  if (pressed) p.queued = true;
  if (!p.queued || p.dashing) return;
  p.queued = false;
  if (p.slamCd) return;
  p.slamCd = p.slamMax;
  const boosted = p.boost > 0;
  p.boost = 0;
  const range = (boosted ? 4.6 : 3.15) + (p.perk === 'quake' ? 1 : 0);
  s.shots = s.shots.filter(b => !b.bad || distance(p, b) > range + b.r);
  breakSeals(s,p,range);
  emit(s, 'slam', p, boosted ? 1.9 : 1.4, { range, boosted });
  if (p.crown) {
    for (let i = 0; i < 14; i++) shoot(s, p, TAU * i / 14, 'crown', 18, 12, 0.25);
  }
  for (const e of s.enemies) {
    if (distance(e, p) > range + e.r) continue;
    hit(s, e, (boosted ? 54 : 27) + (e.chill ? 24 : 0), 'slam', p.id);
    e.chill = 0;
  }
}

function chain(s, count) {
  s.combo = count;
  s.multi = 1 + Math.min(10, Math.max(0, count - 1)) / 5;
  s.bestCombo = Math.max(s.bestCombo, count);
  s.comboCd = count ? 3.25 : 0;
}

function hurt(s, damage, source) {
  const p = s.player;
  if (p.invuln > 0) return;
  damage = Math.min(p.hp, s.hard ? Math.round(damage * 1.25) : damage);
  p.hp -= damage;
  chain(s, 0);
  p.invuln = 0.65;
  emit(s, 'hurt', p, 1.2, { source, damage });
}

function strike(s, e, spec) {
  const at = { x: e.tx, z: e.tz };
  if (e.kind === 'archer') {
    for(const curve of e.captain?[-.28,0,.28]:[0])shoot(s, e, bearing(e, at)+curve, 'arrow', spec.damage, 9.2, e.range, true);
    return;
  }
  if(e.captain&&e.kind==='mage')s.land.wanted.active.echo={...at,source:e.id,wind:1.35,windMax:1.35,range:3.2};
  if (e.kind === 'knight' || e.kind === 'champion') {
    const angle = bearing(e, at);
    e.x = at.x - Math.cos(angle) * 1.1;
    e.z = at.z - Math.sin(angle) * 1.1;
    confine(e);
  }
  if (e.kind === 'champion') {
    const count = e.hp < e.maxHp / 2 ? 12 : 8;
    const heading = bearing(e, at);
    for (let i = 0; i < count; i++) {
      shoot(s, e, heading + TAU * i / count, 'sunburst', 12, 6.25, 0.2, true);
    }
  }
  emit(s, 'strike', at, e.kind === 'champion' ? 1.6 : 0.8, { range: e.range, source: e.id, kind: e.kind });
  if (distance(s.player, at) <= e.range) hurt(s, spec.damage, e.id);
}

function invade(s, e, dt) {
  // Only new casts aim at the double. A windup already on the ground never moves.
  const lure=s.land?.wanted?.decoy;
  const p=lure&&distance(e,lure)<14?lure:s.player;
  const spec = heroes[e.kind];
  e.chill = tick(e.chill, dt);
  if (e.wind > 0) {
    e.wind = tick(e.wind, dt);
    if (!e.wind) {
      strike(s, e, spec);
      e.cool = spec.rest * (s.hard ? 0.85 : 1);
    }
    return;
  }
  e.cool = tick(e.cool, dt);
  const d = distance(p, e);
  if (d <= spec.reach && !e.cool) {
    const lead = p.dashing ? 0 : spec.lead || 0;
    const aim = { x: p.x + p.vx * lead, z: p.z + p.vz * lead, r: 0, outside: !!s.land };
    confine(aim);
    e.tx = aim.x;
    e.tz = aim.z;
    e.vx = e.vz = 0;
    e.wind = e.windMax;
    return;
  }
  const stop = spec.stop ?? p.r + e.r;
  if (d <= stop) {
    e.vx = e.vz = 0;
    return;
  }
  const speed = spec.speed * (s.hard ? 1.16 : 1) * (e.chill ? 0.48 : 1);
  const angle = bearing(e, p);
  e.vx = Math.cos(angle) * speed;
  e.vz = Math.sin(angle) * speed;
  travel(e, dt);
}

// Only free movers yield; moving a winding archer would change its firing line.
function separate(enemies) {
  for (let i = 0; i < enemies.length; i++) {
    const a = enemies[i];
    for (let j = i + 1; j < enemies.length; j++) {
      const b = enemies[j];
      if (a.wind && b.wind) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const radius = a.r + b.r;
      const d2 = dx * dx + dz * dz;
      if (d2 >= radius * radius) continue;
      const d = Math.sqrt(d2);
      const push = (radius - d) * (a.wind || b.wind ? 0.5 : 0.25);
      const x = d ? dx * push / d : push;
      const z = d ? dz * push / d : 0;
      if (!a.wind) {
        a.x -= x;
        a.z -= z;
        confine(a);
      }
      if (!b.wind) {
        b.x += x;
        b.z += z;
        confine(b);
      }
    }
  }
}

function hit(s, e, amount, skill, source) {
  if (e.hp <= 0 || shielded(s,e)) return;
  const damage = Math.min(amount, e.hp);
  e.hp -= damage;
  const info = { target: e.id, kind: e.kind, skill, source };
  emit(s, 'hit', e, Math.min(1.6, 0.4 + damage / 40), { ...info, damage });
  if (e.hp > 0) return;
  chain(s, s.combo + 1);
  s.kills++;
  s.remaining--;
  const score = Math.round(e.maxHp * 3 * s.multi);
  s.score += score;
  emit(s, 'kill', e, 1.1, { ...info, score });
  const kind = s.kills % 5 === 0 ? 'heart' : 'gold';
  s.drops.push({ id: s.nextId++, kind, x: e.x, z: e.z, life: 7 });
}

function collect(s, dt) {
  const p = s.player;
  s.drops = s.drops.filter(d => {
    d.life -= dt;
    if (d.life <= 0) return false;
    const gap = distance(p, d);
    const feast = p.crown === 'feast';
    if (!feast && gap > 1.85) return true;
    if (gap > p.r + 0.3) {
      d.x += (p.x - d.x) * 12 * dt / gap;
      d.z += (p.z - d.z) * 12 * dt / gap;
      return true;
    }
    const heal = Math.min(p.maxHp - p.hp, d.kind === 'heart' ? 12 : feast ? 2 : 0);
    const score = Math.round(30 * s.multi);
    if (d.kind === 'gold') {
      p.dashCd = tick(p.dashCd, 0.2);
      p.slamCd = tick(p.slamCd, 0.3);
    }
    s.score += score;
    p.hp += heal;
    emit(s, 'pickup', d, heal ? 1 : 0.6, { id: d.id, kind: d.kind, heal, score });
    return false;
  });
}

function shoot(s, from, angle, skill, damage, speed, r, bad = false) {
  const vx = Math.cos(angle) * speed;
  const vz = Math.sin(angle) * speed;
  const id = s.nextId++;
  const info = { id, source: from.id, skill, bad, vx, vz };
  const shot = { ...info, x: from.x, z: from.z, r, damage, life: 2.5 };
  if (skill === 'spit' && s.player.element === 'thorn') shot.pierced = [];
  if(from.contract)shot.contract=from.contract;
  s.shots.push(shot);
  emit(s, 'shot', from, bad ? 0.8 : 0.5, info);
}

function spit(s, dt) {
  const p = s.player;
  p.spitCd = tick(p.spitCd, dt);
  if (p.spitCd > 0) return;
  const target = closest(s, p);
  if (!target) return;
  const angle = bearing(p, target);
  const damage = p.crown === 'fury' ? 21 : p.crown ? 14 : 10;
  shoot(s, p, angle, 'spit', damage, 17, 0.24);
  if (p.perk === 'fork') {
    for (const arc of [-0.3, 0.3]) shoot(s, p, angle + arc, 'spit', Math.ceil(damage / 2), 17, 0.18);
  }
  p.spitCd = p.crown ? 0.35 : 0.45;
}

function follow(a, x, z, speed, dt) {
  const dx = x - a.x;
  const dz = z - a.z;
  const scale = Math.min(speed / (Math.hypot(dx, dz) || 1), 1 / dt);
  a.vx = dx * scale;
  a.vz = dz * scale;
  travel(a, dt);
}

const recovery = a => a.bonded ? 0.6 : 1;

function assist(s, a, dt) {
  const p = s.player;
  a.cool = tick(a.cool, dt);
  const target = closest(s, a);
  if (a.kind === 'bat' && target && a.cool < 0.55) {
    follow(a, target.x, target.z, 11, dt);
    if (!a.cool && distance(target, a) <= a.r + target.r + 0.1) {
      hit(s, target, 13, 'bite', a.id);
      a.cool = 1.05 * recovery(a);
    }
  } else if (a.kind === 'wisp') {
    const angle = s.time * 2.9;
    follow(a, p.x + Math.cos(angle) * 1.95, p.z + Math.sin(angle) * 1.95, 20, dt);
    if (target && !a.cool) {
      shoot(s, a, bearing(a, target), 'spark', 8, 14, 0.22);
      a.cool = 0.95 * recovery(a);
    }
  } else if (a.kind === 'mushroom') {
    follow(a, p.x + 1.25, p.z + 0.7, 8.5, dt);
    a.healCd = tick(a.healCd, dt);
    if (!a.healCd) {
      const heal = Math.min(8, p.maxHp - p.hp);
      p.hp += heal;
      a.healCd = 6 * recovery(a);
      if (heal) emit(s, 'heal', p, 0.8, { heal, source: a.id });
    }
    if (!a.cool) {
      for (const e of s.enemies) if (distance(p, e) <= 3.2) hit(s, e, 11, 'spores', a.id);
      a.cool = 2.15 * recovery(a);
    }
  } else {
    follow(a, p.x - 1.25, p.z - 0.7, 10, dt);
  }
}

function projectiles(s, dt) {
  s.shots = s.shots.filter(b => {
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.life -= dt;
    if (b.life <= 0 || (!s.land && Math.hypot(b.x, b.z) > 10.4)) return false;
    if (b.bad) {
      const lure=s.land?.wanted?.decoy;
      if(lure&&distance(b,lure)<=b.r+lure.r)return false;
      if (s.allies.some(a => a.kind === 'wisp' && distance(b, a) <= b.r + a.r)) return false;
      if (distance(b, s.player) > b.r + s.player.r) return true;
      if (s.player.dashing) perfect(s, b.source);
      else hurt(s, b.damage, b.source);
      return false;
    }
    for (const e of s.enemies) {
      if (e.hp <= 0 || distance(e, b) > e.r + b.r) continue;
      if (b.pierced?.includes(e.id)) continue;
      hit(s, e, b.damage, b.skill, b.source);
      if (b.pierced) {
        b.pierced.push(e.id);
        continue;
      }
      if (b.skill === 'spit' && s.player.element === 'frost') e.chill = 2.4;
      if (b.skill === 'spit' && s.player.element === 'ember') {
        for (const other of s.enemies) {
          if (other !== e && distance(e, other) <= 2.35) {
            hit(s, other, Math.ceil(b.damage * 0.7), 'splash', b.source);
          }
        }
      }
      return false;
    }
    return true;
  });
}

export function fightTick(s, input = {}, dt = 1 / 60) {
  s.events = [];
  if (s.phase !== 'fight') return;
  s.time += dt;
  s.comboCd = tick(s.comboCd, dt);
  if (s.combo && !s.comboCd) chain(s, 0);
  if(s.land?.wanted)doubleTick(s,input,dt,hit,hurt);
  move(s, input, dt);
  slam(s, input.slam, dt);
  spit(s, dt);
  for (const a of s.allies) assist(s, a, dt);
  projectiles(s, dt);
  for (const e of s.enemies) if (e.hp > 0 && (!s.land || e.alert)) invade(s, e, dt);
  s.enemies = s.enemies.filter(e => e.hp > 0);
  separate(s.enemies);
  if (!s.player.hp) {
    s.phase = 'lost';
    emit(s, 'lose', s.player, 2);
    return;
  }
  collect(s, dt);
}

export function step(s, input = {}, dt = 1 / 60) {
  fightTick(s, input, dt);
  if (s.phase !== 'fight') return;
  if (!s.remaining && s.wave === waves.length) {
    s.phase = 'won';
    emit(s, 'win', s.player, 2);
    return;
  }
  if (!s.remaining) {
    s.phase = 'choice';
    s.choices = offers(s).map(c => ({ ...c }));
    return;
  }
  s.spawnCd = tick(s.spawnCd, dt);
  if (s.pack < waves[s.wave - 1].packs.length && (!s.spawnCd || !s.enemies.length)) spawn(s);
}

export function choose(s, id) {
  s.events = [];
  if (s.phase !== 'choice' || !s.choices.some(c => c.id === id)) return false;
  const p = s.player;
  if (s.wave === 2) {
    p.form = p.element = id;
    p.r = 0.7;
  } else if (s.wave === 3) {
    p.perk = id;
    if (id === 'spring') p.dashMax = 1;
    if (id === 'quake') p.slamMax = 2.5;
  } else if (s.wave === 5) {
    p.form = 'crown';
    p.crown = id;
    p.r = 0.9;
    if (id === 'fortress') {
      p.maxHp += 40;
      p.hp = p.maxHp;
    }
  } else if (id === 'bond') {
    s.allies[0].bonded = true;
  } else {
    s.allies.push({ id: s.nextId++, kind: id, r: 0.4 });
  }
  p.level++;
  p.maxHp += 8;
  p.hp = Math.min(p.maxHp, p.hp + (s.hard ? 22 : 32));
  Object.assign(p, {
    x: 0, z: 0, vx: 0, vz: 0, dashing: 0, invuln: 0, queued: false,
    dashCd: 0, slamCd: 0, boost: 0, spitCd: 0.2,
  });
  s.wave++;
  begin(s);
  emit(s, 'evolve', p, 1.6, { id, form: p.form, element: p.element });
  return true;
}
