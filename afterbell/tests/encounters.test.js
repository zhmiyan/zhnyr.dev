import test from "node:test";
import assert from "node:assert/strict";
import { newShift, tick } from "../game/shift.js";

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
