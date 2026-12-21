import test from "node:test";
import assert from "node:assert/strict";
import { newShift, tick, newCrew, tickCrew, choose } from "../game/shift.js";
import { hurt } from "../game/combat.js";
import { buy, leaveShop } from "../game/fares.js";
import { stationFor } from "../game/station.js";
function free(s, id) {
  s.phase = "choice";
  assert.ok(choose(s, id), `free ${id}`);
}
const moth = (id, x, z, hp = 2) => ({
  id,
  x,
  z,
  hp,
  kind: "tallow",
  mode: "rest",
  t: 10,
});
test("Comet spurs pierce on a dash once per target; they interrupt, drop loot and can hit again next dash", () => {
  const s = newShift();
  free(s, "comet");
  s.serial = 3;
  const a = moth(1, 0, 2.4),
    b = moth(2, 0, 1, 1),
    c = moth(3, 2, 2);
  s.enemies = [a, b, c];
  tick(s, { dash: true });
  for (let i = 0; i < 15; i++) tick(s);
  assert.equal(a.hp, 1);
  assert.equal(c.hp, 2);
  assert.equal(s.swats, 1);
  assert.equal(s.enemies.length, 2);
  assert.ok(s.fares > 0);
  s.p.cool = 0;
  tick(s, { dash: true, z: 1 });
  for (let i = 0; i < 15; i++) tick(s);
  assert.equal(a.hp, 0);
  assert.equal(s.swats, 2);
  assert.equal(s.legKills, 2);
});

test("Milk glass protects a newly caught note on Static without shortening a longer shield", () => {
  for (const prior of [0, 2.4]) {
    const s = newShift({ rule: "static" });
    free(s, "milk");
    s.p.guard = prior;
    s.rings = [{ id: 1, r: 3.2, spent: false }];
    tick(s, { dash: true });
    assert.ok(s.note);
    assert.ok(s.p.guard >= Math.max(1.5, prior - 0.02));
    for (let i = 0; i < 17; i++) tick(s);
    hurt(s, s.p);
    assert.equal(s.hits, 0);
    assert.ok(s.note);
  }
});
test("Encore pin refreshes the whole crew only when a bell rings", () => {
  const s = newCrew("mothline", [
    { slot: 1, role: "nox" },
    { slot: 2, role: "pip" },
  ]);
  free(s, "encore");
  tickCrew(s, { 1: { skill: true }, 2: { skill: true } });
  assert.ok(s.crew.every((a) => a.p.skillCool > 1));
  const a = s.crew[1];
  a.note = true;
  Object.assign(a.p, stationFor(s.line).route[0]);
  tickCrew(s);
  assert.equal(s.lit, 1);
  assert.ok(s.crew.every((a) => a.p.skillCool === 0));
});
test("Nine lives protects each keeper from one knockout, not ordinary damage or a second knockout", () => {
  const s = newCrew("mothline", [{ slot: 1 }, { slot: 2 }]);
  s.phase = "shop";
  s.fares = 7;
  assert.ok(buy(s, "nine"));
  assert.ok(!buy(s, "nine"));
  assert.equal(s.fares, 3);
  assert.ok(buy(s, "milk"));
  leaveShop(s);
  for (const { p } of s.crew) {
    p.hp = 2;
    hurt(s, p);
    assert.equal(p.hp, 1);
    p.guard = 0;
    s.chain = 3;
    hurt(s, p);
    assert.equal(p.hp, 1);
    assert.equal(s.chain, 0);
    assert.ok(p.guard > 0);
    p.guard = 0;
    hurt(s, p);
    assert.equal(p.hp, 0);
  }
  assert.equal(s.events.filter((e) => e === "nine").length, 2);
  assert.equal(s.hits, 6);
  const fresh = newShift();
  fresh.p.hp = 1;
  hurt(fresh, fresh.p);
  assert.equal(fresh.p.hp, 0);
});
