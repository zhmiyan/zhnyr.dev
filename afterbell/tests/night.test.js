import test from "node:test";
import assert from "node:assert/strict";
import { newShift, tick, newCrew, tickCrew, seatView } from "../game/shift.js";
import { stationFor, gate } from "../game/station.js";
import { ruleFor, rules } from "../game/rules.js";

const crew = (id) => newCrew("mothline", [{ slot: 1 }, { slot: 2 }], id);
test("only authored rules can change the score of a dash", () => {
  for (const rule of [
    undefined,
    "constructor",
    "unknown",
    ["cargo"],
    { score: 100 },
    "tide",
    "swarm",
    "static",
    "cargo",
    "lastcall",
  ]) {
    const s = newShift({ rule });
    const known =
      typeof rule === "string" &&
      ["tide", "swarm", "static", "cargo", "lastcall"].includes(rule);
    assert.equal(s.rule, known ? rule : "standard");
    s.rings = [{ id: 1, r: s.p.z }];
    tick(s, { dash: true, score: 50000 });
    assert.equal(s.score, Math.round(100 * ruleFor(s.rule).score));
    if (known) assert.ok(s.score > 100);
  }
});
test("High Tide accelerates rings, Rush Hour spawns sooner, Heavy Mail only slows carriers", () => {
  const normal = newShift(),
    tide = newShift({ rule: "tide" }),
    swarm = newShift({ rule: "swarm" }),
    cargo = newShift({ rule: "cargo" });
  const all = [normal, tide, swarm, cargo];
  for (let n = 0; n < 105; n++) for (const s of all) tick(s);
  assert.equal(normal.enemies.length, 0);
  assert.equal(swarm.enemies.length, 1);
  assert.ok(tide.rings[0].r > normal.rings[0].r);
  tick(normal, { x: 1 });
  tick(cargo, { x: 1 });
  assert.equal(cargo.p.x, normal.p.x);
  cargo.note = normal.note = true;
  tick(normal, { x: 1 });
  tick(cargo, { x: 1 });
  assert.ok(cargo.p.x < normal.p.x);
});
test("Static only strips the struck keeper's note, not a guarded ally's", () => {
  const s = crew("static");
  const [a, b] = s.crew;
  a.note = b.note = true;
  b.p.guard = 2;
  s.enemies = [
    {
      kind: "ink",
      id: 1,
      hp: 1,
      x: 0,
      z: 3.3,
      aimX: 0,
      aimZ: 1,
      mode: "lunge",
      t: 0.2,
    },
  ];
  tickCrew(s);
  assert.equal(a.note, false);
  assert.equal(b.note, true);
  assert.equal(seatView(s, 2).rule, "static");
  assert.ok(s.events.includes("fumble"));
});
test("Last Call stops at the deadline including boarding, not during purchases", () => {
  const s = crew("lastcall");
  assert.ok(s.deadline >= stationFor(s.line).par);
  s.clock = s.deadline - 0.01;
  s.phase = "shop";
  tickCrew(s);
  assert.equal(s.phase, "shop");
  s.phase = "boarding";
  s.train = 1;
  for (const a of s.crew) Object.assign(a.p, gate);
  const early = structuredClone(s);
  early.clock -= 1;
  tickCrew(early);
  assert.equal(early.phase, "won");
  tickCrew(s);
  assert.equal(s.phase, "lost");
  assert.equal(s.expired, true);
  assert.equal(s.result, null);
  const normal = newShift();
  normal.clock = 500;
  tick(normal);
  assert.equal(normal.phase, "play");
});
