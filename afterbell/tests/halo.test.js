import test from "node:test";
import assert from "node:assert/strict";
import { attackFor, attacks, species, warning } from "../game/bestiary.js";
import { newShift, tick, newCrew, tickCrew } from "../game/shift.js";
import { lines } from "../game/station.js";
import { validate } from "../scripts/validate.mjs";
import { makeMoth, palette } from "../client/models.js";
import { drawMoth } from "../client/moths.js";

function halo(s) {
  assert.ok(species.halo, "Halo moth is in the bestiary");
  const e = {
    id: ++s.serial,
    kind: "halo",
    hp: species.halo.hp,
    x: 0,
    z: 0,
    mode: "drift",
    t: 0,
    turn: 0,
  };
  s.enemies.push(e);
  s.spawn = 100;
  return e;
}

test("Halo moth locks a hollow disc on itself for the whole windup", () => {
  const s = newShift(),
    e = halo(s);
  Object.assign(s.p, { x: 2, z: 0 });
  tick(s);
  const w = warning(e);
  assert.deepEqual([w.shape, w.x, w.z, w.progress], ["disc", 0, 0, 0]);
  assert.ok(w.inner > 0 && w.inner < 2 && w.radius > 2);
  assert.equal(w.inner, attackFor(e).inner);
  assert.equal(w.radius, attackFor(e).radius);
  s.p.x = -4;
  tick(s);
  assert.deepEqual(warning(e), { ...w, progress: warning(e).progress });
  assert.ok(warning(e).progress > 0);
});

test("the flash checks each keeper's final distance, from the inner rim up to but not including the outer rim", () => {
  const s = newCrew(
    "mothline",
    [1, 2, 3, 4].map((slot) => ({ slot })),
  );
  const e = halo(s);
  for (const { p } of s.crew) Object.assign(p, { x: 2, z: 0 });
  tickCrew(s);
  const { inner, radius } = warning(e);
  s.p.x = inner - 0.05;
  s.crew[1].p.x = -inner;
  s.crew[2].p.x = radius;
  const protectedRun = structuredClone(s),
    interrupted = structuredClone(s);
  protectedRun.crew[1].p.guard = 2;
  tickCrew(interrupted, { 4: { swing: true } });
  for (let i = 0; i < 90; i++) {
    tickCrew(s);
    tickCrew(protectedRun, { 4: { dash: protectedRun.enemies[0].t < 0.03 } });
    tickCrew(interrupted);
  }
  assert.deepEqual(
    s.crew.map((a) => a.p.hp),
    [4, 3, 4, 3],
  );
  assert.equal(s.hits, 2);
  assert.equal(e.mode, "rest");
  assert.equal(warning(e), null);
  assert.equal(protectedRun.hits, 0);
  assert.equal(interrupted.enemies[0].hp, 1);
  assert.equal(interrupted.hits, 0);
});

test("Eclipse Queen alternates halo and rush, but the final bell can bypass her", (t) => {
  assert.ok(species.eclipse, "Eclipse Queen is in the bestiary");
  lines.trial = {
    ...lines.pier,
    id: "trial",
    guardian: { kind: "eclipse", x: 0, z: 1.3 },
  };
  t.after(() => delete lines.trial);
  const s = newShift({ line: "trial" });
  s.lit = lines.trial.route.length - 1;
  s.spawn = 0;
  tick(s);
  s.spawn = 100;
  const queen = s.enemies[0];
  assert.ok(queen.boss && [5, 6].includes(queen.hp));
  assert.equal(attackFor(queen), attackFor({ kind: "halo" }));
  assert.equal(warning(queen).inner, attackFor(queen).inner);
  const fight = structuredClone(s);
  for (let i = 0; i < 165; i++) tick(s);
  assert.equal(warning(queen).shape, "lane");
  assert.equal(warning(queen).inner, undefined);
  for (let i = 0; i < 90; i++) tick(s);
  assert.equal(queen.turn, 2);
  assert.equal(attackFor(queen), attackFor({ kind: "halo" }));
  Object.assign(s.p, lines.trial.route.at(-1));
  s.note = true;
  tick(s);
  assert.equal(s.phase, "boarding");
  assert.equal(s.guardianDefeated, false);

  for (let i = 0; i < 180 && fight.enemies.length; i++) {
    fight.p.z = fight.enemies[0].z + 1;
    tick(fight, { swing: true });
  }
  assert.equal(fight.guardianDefeated, true);
  assert.equal(fight.swats, 1);
  fight.spawn = 0;
  tick(fight);
  assert.equal(fight.enemies[0].boss, false);
});

test("only discs can have a positive, finite inner radius smaller than the outer one", (t) => {
  t.after(() => delete attacks.probe);
  validate();
  for (const inner of [
    -1,
    0,
    NaN,
    Infinity,
    "1",
    null,
    attacks.halo.radius,
    10,
  ]) {
    attacks.probe = { ...attacks.halo, inner };
    assert.throws(() => validate(), /probe.*inner/);
  }
  attacks.probe = { ...attacks.rush, inner: 0.1 };
  assert.throws(() => validate(), /probe.*inner/);
});

test("3D warning shades only the damage band and keeps the mint refuge clear across pooled casts", () => {
  const m = makeMoth(),
    s = newShift(),
    e = halo(s);
  Object.assign(s.p, { x: 2, z: 0 });
  tick(s);
  const { inner, radius } = warning(e);
  function rings() {
    const visible = [];
    m.tell.traverseVisible((o) => {
      if (o.geometry?.type === "RingGeometry") visible.push(o);
    });
    return visible;
  }
  for (const progress of [0, 0.5, 0.99]) {
    e.t = attacks.halo.windup * (1 - progress);
    drawMoth(m, e, s.clock, progress === 0.5);
    const rim = rings().find((o) => o.material.color.getHex() === palette.mint);
    assert.ok(rim, "mint boundary for the safe center");
    assert.equal(rim.geometry.parameters.outerRadius * rim.scale.x, inner);
    const band = rings().find((o) => o.material.transparent);
    assert.ok(band && band.material.opacity > 0 && band.material.opacity < 1);
    assert.equal(band.geometry.parameters.innerRadius * band.scale.x, inner);
    assert.equal(band.geometry.parameters.outerRadius * band.scale.x, radius);
    for (const o of rings())
      if (o !== rim) {
        assert.ok(
          o.geometry.parameters.innerRadius * o.scale.x >= inner,
          "no danger cue inside the safe zone",
        );
      }
  }
  for (const kind of ["needle", "tallow"]) {
    e.kind = kind;
    e.t = attackFor(e).windup / 2;
    drawMoth(m, e, s.clock, false);
    assert.deepEqual(rings(), [m.target, m.timer]);
    assert.ok(m.timer.scale.x < m.target.scale.x);
    assert.equal(m.rails[0].visible, kind === "needle");
  }
  e.mode = "rest";
  drawMoth(m, e, s.clock, false);
  assert.equal(rings().length, 0);
});
