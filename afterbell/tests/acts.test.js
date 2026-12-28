import test from "node:test";
import assert from "node:assert/strict";
import { depart, onward, tally, tours } from "../game/express.js";
import { tick, tickCrew, choose, seatView } from "../game/shift.js";
import { guide } from "../game/guide.js";
import { gate, stationFor } from "../game/station.js";
import { hit } from "../game/combat.js";
import { leaveShop } from "../game/fares.js";
import { validate } from "../scripts/validate.mjs";
import { earned } from "../game/stamps.js";
const tour = "curtain";
function at(p, { x, z }) {
  Object.assign(p, { x, z });
}
function bell(s) {
  s.note = true;
  at(s.p, stationFor(s.line).route[s.lit]);
  tick(s);
}
test("only a boss ticket starts with a masked guardian, immune even to a skill", () => {
  const s = depart({ tour, role: "keeper", line: "theatre" });
  assert.equal(s.line, "pier");
  assert.equal(s.duel, true);
  const boss = s.enemies[0];
  assert.equal(boss.kind, "regent");
  assert.ok(boss.boss && boss.masked);
  const before = boss.hp;
  tick(s, { skill: true });
  assert.ok(s.p.skillCool > 0);
  hit(s, boss, s.p);
  assert.equal(boss.hp, before);
  for (const other of [depart({ line: "pier" }), depart({ tour: "fair" })]) {
    assert.ok(!other.duel);
    assert.equal(other.enemies.length, 0);
  }
});

test("each mask takes one bell; neither a hoarded note nor simultaneous attacks can skip an act", () => {
  const s = depart({ tour }),
    boss = s.enemies[0];
  bell(s);
  assert.equal(s.phase, "choice");
  assert.equal(s.enemies[0], boss);
  assert.equal(boss.masked, false);
  assert.ok(choose(s, "comet"));
  bell(s);
  assert.equal(s.lit, 1);
  assert.ok(s.note);
  assert.equal(guide(s).target, boss);
  assert.match(guide(s).text, /Swing/);
  for (let i = 0; i < 10; i++) hit(s, boss, s.p);
  assert.equal(boss.hp, Math.floor(boss.maxHp / 2));
  assert.equal(boss.masked, true);
  assert.equal(guide(s).target, stationFor(s.line).route[1]);
  tick(s);
  assert.equal(s.phase, "shop");
  assert.equal(boss.masked, false);
  assert.ok(leaveShop(s));
  at(s.p, gate);
  for (let i = 0; i < 65; i++) tick(s);
  assert.equal(s.phase, "play");
  assert.equal(s.train, 0);
  at(s.p, boss);
  for (let i = 0; i < 100 && s.phase === "play"; i++) tick(s, { swing: true });
  assert.ok(s.guardianDefeated);
  assert.equal(s.phase, "boarding");
  assert.equal(guide(s).target, gate);
  assert.equal(s.enemies.length, 0);
  at(s.p, gate);
  for (let i = 0; i < 65; i++) tick(s);
  assert.equal(s.phase, "won");
  assert.deepEqual(earned(s), ["board"]);
  const n = onward(s);
  assert.equal(n.line, "crown");
  assert.equal(n.enemies[0].kind, "eclipse");
  assert.ok(n.enemies[0].masked);
  assert.deepEqual(n.gear, ["comet"]);
});

test("partner delivers with an escort and an armed ally; the shared act survives handoff", () => {
  const seats = [{ slot: 1 }, { slot: 3 }];
  const s = depart({ tour, seats });
  const boss = s.enemies[0];
  assert.equal(boss.hp, 7);
  const [first, other] = s.crew;
  first.note = other.note = true;
  at(other.p, stationFor(s.line).stray);
  at(first.p, stationFor(s.line).route[0]);
  tickCrew(s);
  assert.equal(s.fares, 4);
  assert.ok(s.rescue.safe);
  assert.ok(choose(s, "nine"));
  s.crew.shift();
  s.p = other.p;
  const view = seatView(s, 3);
  assert.ok(guide(view).attack);
  assert.equal(view.enemies[0].hp, 7);
  assert.ok(view.note);
  for (let i = 0; i < 8; i++) hit(s, boss, s.p);
  assert.equal(boss.hp, 3);
  assert.equal(boss.masked, true);
  at(other.p, stationFor(s.line).route[1]);
  tickCrew(s);
  assert.equal(s.phase, "shop");
  assert.equal(s.fares, 6);
});
test("new rush itineraries require a guardian and room for two mask bells", () => {
  for (const stops of [
    ["pier", "mothline", "crown"],
    ["pier", "theatre", "apricot"],
  ])
    assert.throws(
      () => validate({ tours: { probe: { ...tours.curtain, stops } } }),
      /probe.*guardian/,
    );
});

test("ride the full rush with real movement, catch timing and swings, no scripted damage", () => {
  let s = depart({ tour, role: "bellguard" });
  for (const [stage, id] of tours.curtain.stops.entries()) {
    assert.equal(s.line, id);
    for (let i = 0; i < 60 * 62; i++) {
      if (s.phase === "choice") choose(s, ["sweep", "tempo", "lining"][stage]);
      if (s.phase === "shop") leaveShop(s);
      if (["won", "lost"].includes(s.phase)) break;
      const { target, timing, attack } = guide(s);
      const move = s.note || timing || attack || s.phase === "boarding";
      tick(s, {
        x: move ? target.x - s.p.x : 0,
        z: move ? target.z - s.p.z : 0,
        dash: timing,
        swing: true,
        skill: s.p.skillCool === 0,
      });
    }
    assert.equal(
      s.phase,
      "won",
      `${id}: ${s.phase} at ${s.lit}, ${s.p.hp} hearts`,
    );
    assert.equal(s.lit, 2);
    assert.equal(s.guardianDefeated, true);
    if (stage < 2) s = onward(s);
  }
  assert.ok(tally(s).stars.includes("finish"));
  assert.equal(onward(s), null);
});

test("the boss mask comes off on the same pooled model when the bell rings", async () => {
  const { makeMoth } = await import("../client/models.js");
  const { drawMoth } = await import("../client/moths.js");
  const s = depart({ tour }),
    model = makeMoth(),
    e = s.enemies[0];
  drawMoth(model, e, 0, true);
  assert.ok(model.mask?.visible);
  bell(s);
  drawMoth(model, e, 1, true);
  assert.equal(model.mask.visible, false);
  drawMoth(model, { ...e, boss: false, kind: "spot" }, 0, false);
  assert.equal(model.crown.visible, false);
  assert.equal(model.mask.visible, false);
});
