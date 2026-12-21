import test from "node:test";
import assert from "node:assert/strict";
import { newShift, tick } from "../game/shift.js";
import { attackFor, warning } from "../game/bestiary.js";
import { nextLine, stationFor } from "../game/station.js";

const step = (s, n) => {
  for (let i = 0; i < n; i++) tick(s);
};
function spawn(line, lit = 0) {
  const s = newShift({ line });
  s.lit = lit;
  s.spawn = 0;
  tick(s);
  s.spawn = 100;
  return s;
}

test("Needlewing locks its rush instead of steering after the warning", () => {
  const s = spawn("exchange"),
    e = s.enemies[0];
  assert.equal(e.kind, "needle");
  Object.assign(e, { x: -4, z: s.p.z });
  tick(s);
  assert.equal(e.mode, "warn");
  assert.ok(e.t >= 0.7);
  const direct = structuredClone(s);
  s.p.z -= 2;
  step(s, 100);
  step(direct, 100);
  assert.equal(s.p.hp, 4);
  assert.equal(direct.p.hp, 3);
  assert.equal(e.mode, "rest");
});
test("Cinder marks the floor where a keeper stood; leaving, guarding or interrupting prevents a hit", () => {
  const s = spawn("glassroof"),
    e = s.enemies[0];
  assert.equal(e.kind, "cinder");
  Object.assign(e, { x: 1.3, z: s.p.z });
  tick(s);
  assert.equal(e.mode, "warn");
  assert.equal(e.markX, s.p.x);
  const late = structuredClone(s),
    safe = structuredClone(s),
    early = structuredClone(s);
  s.p.z -= 2;
  safe.p.guard = 3;
  tick(early, { swing: true });
  for (const run of [s, safe, late, early]) step(run, 75);
  assert.equal(late.p.hp, 3);
  for (const run of [s, safe, early]) assert.equal(run.p.hp, 4);
  assert.equal(early.swats, 1);
  assert.equal(early.drops[0].value, 2);
});
test("the painted warning follows the locked attack rather than the nearest player", async () => {
  const book = await import("../game/bestiary.js");
  assert.equal(typeof book.warning, "function");
  for (const line of ["exchange", "glassroof"]) {
    const s = spawn(line),
      e = s.enemies[0];
    assert.equal(book.warning(e), null);
    Object.assign(e, { x: -3, z: s.p.z });
    tick(s);
    const w = book.warning(e);
    const a = book.attackFor(e);
    assert.equal(w.radius, a.radius);
    if (a.shape === "lane") {
      assert.equal(w.x, -3);
      assert.equal(w.dx, a.distance);
      assert.equal(w.dz, 0);
    } else assert.deepEqual([w.x, w.z], [s.p.x, s.p.z]);
    s.p.z -= 3;
    tick(s);
    assert.equal(w.z, book.warning(e).z);
    assert.ok(book.warning(e).progress > w.progress);
  }
});
test("a single Regent cycles spells; killing it pays once and does not gate the tram", () => {
  const s = spawn("pier", 3),
    e = s.enemies[0];
  assert.equal(e.boss, true);
  s.p.guard = 20;
  step(s, 165);
  assert.equal(e.turn, 1);
  assert.equal(e.mode, "warn");
  step(s, 60);
  assert.equal(e.mode, "lunge");
  for (let i = 0; i < 6; i++) {
    s.p.x = e.x + 1;
    s.p.z = e.z;
    tick(s, { swing: true });
    step(s, 28);
  }
  assert.ok(s.guardianDefeated);
  assert.equal(s.swats, 1);
  assert.equal(s.phase, "play");
  assert.equal(
    s.fares +
      s.drops.filter((d) => d.kind === "fare").reduce((n, d) => n + d.value, 0),
    4,
  );
  for (let i = 0; i < 10; i++) {
    s.spawn = 0;
    tick(s);
  }
  assert.ok(s.enemies.every((e) => !e.boss));
});

test("Tallow bursts around itself after its warning; walking out or interrupting prevents the hit", () => {
  const s = spawn("moonrail"),
    e = s.enemies[0];
  assert.equal(e.kind, "tallow");
  assert.equal(e.hp, 2);
  Object.assign(e, { x: s.p.x + 1.5, z: s.p.z });
  tick(s);
  assert.equal(e.mode, "warn");
  const w = warning(e);
  assert.deepEqual([w.shape, w.x, w.z], ["disc", e.x, e.z]);
  assert.equal(w.radius, attackFor(e).radius);
  const walker = structuredClone(s),
    still = structuredClone(s),
    cut = structuredClone(s);
  walker.p.x -= 5;
  cut.p.x = e.x - 1;
  tick(cut, { swing: true });
  step(cut, 8);
  assert.equal(cut.enemies[0].mode, "rest", "a hit cancels the wax burst");
  for (const run of [walker, still]) step(run, 70);
  step(cut, 62);
  assert.equal(walker.p.hp, 4);
  assert.equal(still.p.hp, 3);
  assert.equal(cut.p.hp, 4);
  assert.equal(cut.swats, 0, "the first hit only interrupts its two-hp body");
});

test("a new line is playable through the shared loop with all five bells and no guardian", () => {
  const level = stationFor("moonrail");
  assert.equal(level.route.length, 5);
  assert.equal(level.waves.length, 5);
  assert.equal(level.guardian, undefined);
  assert.equal(nextLine("pier"), "moonrail");
  assert.equal(nextLine("moonrail"), "apricot");
  assert.ok(level.waves.flat().includes("tallow"));
});
