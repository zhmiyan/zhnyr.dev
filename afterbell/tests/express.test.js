import test from "node:test";
import assert from "node:assert/strict";
import { choose, seatView } from "../game/shift.js";
import { tick } from "../game/shift.js";
import { stationFor } from "../game/station.js";
import { equip, upgrades } from "../game/loadout.js";
import {
  depart,
  onward,
  destination,
  tally,
  tours,
  knownTour,
} from "../game/express.js";

test("Milk Run starts at the yard and carries actual gear and a bounded purse only on boarding", () => {
  const a = depart({ tour: "milk", line: "pier", rule: "cargo", role: "pip" });
  assert.equal(a.line, "mothline");
  assert.equal(a.trip.index, 0);
  assert.equal(destination(a), "exchange");
  assert.equal(onward(a), null);
  a.phase = "choice";
  assert.ok(choose(a, "lining"));
  equip(a, "nine");
  a.fares = 12;
  a.p.hp = 1;
  a.p.spare = false;
  a.p.skillCool = 3;
  a.phase = "won";
  a.clock = 16;
  a.score = 1200;
  a.rescue.safe = true;
  const b = onward(a);
  assert.equal(b.line, "exchange");
  assert.equal(b.rule, "cargo");
  assert.equal(b.p.role, "pip");
  assert.equal(b.p.hp, 6);
  assert.equal(b.p.spare, true);
  assert.equal(b.p.skillCool, 0);
  assert.equal(b.fares, 4);
  assert.deepEqual(b.gear, ["lining", "nine"]);
  assert.equal(b.score, 0);
  assert.equal(b.trip.index, 1);
  assert.equal(b.trip.score, 1200);
  assert.equal(b.trip.cats, 1);
  assert.equal(b.note, false);
  assert.equal(b.rescue.safe, false);
  b.phase = "choice";
  assert.equal(choose(b, "lining"), false);
  assert.ok(choose(b, "stride"));
  assert.deepEqual(a.gear, ["lining", "nine"]);
});
test("only a full ticket earns stars; par covers all three stops together", () => {
  let s = depart({ tour: "milk" });
  assert.deepEqual(tally(s).stars, []);
  for (const [i, seconds] of [19, 18, 24].entries()) {
    s.clock = seconds;
    s.score = (i + 1) * 100;
    s.rescue.safe = true;
    s.phase = "won";
    if (i < 2) {
      assert.deepEqual(tally(s).stars, []);
      s = onward(s);
    }
  }
  assert.equal(destination(s), null);
  assert.equal(onward(s), null);
  const t = tally(s);
  assert.equal(t.score, 600);
  assert.equal(t.ms, 61000);
  assert.equal(t.cats, 3);
  assert.deepEqual(t.stars, ["finish", "family", "speed"]);
  s.clock += 0.1;
  s.rescue.safe = false;
  assert.deepEqual(tally(s).stars, ["finish"]);
  s.phase = "lost";
  assert.deepEqual(tally(s).stars, []);
});
test("crew connections follow the remaining seats, while a local ticket or a restart has no luggage", () => {
  const seats = [
    { slot: 1, role: "nox" },
    { slot: 3, role: "courier" },
  ];
  const a = depart({ tour: "milk", rule: "swarm", seats });
  equip(a, "stride");
  a.fares = 3;
  a.score = 1200;
  a.phase = "won";
  const next = onward(a);
  assert.equal(next.crew.length, 2);
  assert.equal(seatView(next, 3).trip.score, 1200);
  assert.equal(next.p.stats.cool, a.p.stats.cool);
  next.crew.shift();
  next.p = next.crew[0].p;
  next.phase = "won";
  const b = onward(next);
  assert.equal(b.line, "apricot");
  assert.equal(b.rule, "swarm");
  assert.equal(b.crew.length, 1);
  assert.equal(seatView(b, 3).p.role, "courier");
  assert.equal(b.fares, 3);
  assert.equal(b.p.stats.cool, a.crew[1].p.stats.cool);
  const restarted = depart({ tour: "milk", line: b.line, seats });
  assert.equal(restarted.trip.index, 0);
  assert.deepEqual(restarted.gear, []);
  assert.equal(knownTour("constructor"), false);
  assert.equal(knownTour(["milk"]), false);
  const local = depart({ line: "mothline" });
  equip(local, "nine");
  local.fares = 9;
  local.phase = "won";
  const reset = onward(local);
  assert.equal(reset.line, "exchange");
  assert.equal(reset.trip, undefined);
  assert.equal(reset.fares, 0);
  assert.deepEqual(reset.gear, []);
});

test("a keeper who already owns every item is never stranded at a free choice", () => {
  const a = depart({ tour: "milk" });
  for (const id of Object.keys(upgrades)) equip(a, id);
  a.phase = "won";
  const b = onward(a);
  b.note = true;
  Object.assign(b.p, stationFor(b.line).route[0]);
  tick(b);
  assert.equal(b.lit, 1);
  assert.equal(b.phase, "play");
});
test("release validation requires three distinct express stops with passengers", async () => {
  const { validate } = await import("../scripts/validate.mjs");
  for (const bad of [
    ["mothline", "exchange", "oops"],
    ["pier", "pier", "crown"],
    ["apricot"],
  ]) {
    assert.throws(
      () =>
        validate({ tours: { ...tours, milk: { ...tours.milk, stops: bad } } }),
      /milk/,
    );
  }
});
