import test from "node:test";
import assert from "node:assert/strict";
import { boot, simulate } from "../core/physics.js";
import { Match } from "../core/match.js";
import { TABLES, spawn, guide, nextLayout } from "../core/table.js";
await boot();
const claw = 9,
  boba = 10,
  zest = 11;
function vector(deg, power = 86) {
  const a = (deg * Math.PI) / 180;
  return { x: (Math.sin(a) * power) / 100, y: (-Math.cos(a) * power) / 100 };
}
test("a real boss collision has a timestamp and a bounce is different from a straight shot or a miss", async () => {
  assert.equal(TABLES[claw]?.name, "Crème Claw");
  const { field } = await import("../core/sea.js");
  const obs = field(TABLES[claw], 0);
  const fire = (deg, power) =>
    simulate(spawn(1), 0, vector(deg, power), claw, obs);
  const direct = fire(0);
  assert.ok(direct.hit.at > 0 && direct.hit.at <= direct.duration);
  assert.equal(direct.hit.bank, false);
  assert.equal(fire(0, 30).hit, null);
  const bank = Array.from({ length: 42 }, (_, n) => fire(18 + n, 100)).find(
    (s) => s.hit?.bank,
  );
  assert.ok(bank, "rail or pop shot must reach the boss");
  assert.ok(guide(spawn(1), 0, claw, 0, 0.85, obs).blocked);
  assert.equal(nextLayout(zest), claw);
  assert.equal(nextLayout(8), 3);
});

function flick(g, a = 0, p = 86, skill = "plain") {
  const now = g.serial * 5000;
  assert.equal(
    g.play(
      g.active,
      { type: "flick", turn: g.key, ...vector(a, p), skill },
      now,
    ),
    true,
  );
  const rolling = g.view(now);
  assert.equal(rolling.phase, "rolling");
  g.advance(now + 4000);
  return rolling;
}
test("shared crew: no forged Burst, no double hits, alternating seats, both win", () => {
  const g = new Match(2, "party", 0, claw);
  assert.equal(g.view(0).raid?.hp, 7);
  const stale = { type: "flick", turn: g.key, ...vector(0), skill: "burst" };
  assert.equal(g.play(0, stale, 0), false);
  assert.equal(g.play(1, { ...stale, skill: "plain" }, 0), false);
  assert.equal(g.play(0, { type: "hold", turn: g.key }, 0), false);
  const f = flick(g);
  assert.equal(f.raid.hp, 7);
  assert.equal(f.trace.hit.damage, 2);
  assert.equal(g.active, 1);
  assert.equal(g.view(5000).raid.hp, 5);
  assert.equal(g.play(1, stale, 5000), false);
  flick(g, -19);
  assert.equal(g.view(10000).raid.fizz, 2);
  assert.equal(
    g.play(0, { ...stale, turn: g.key, skill: "mend" }, 10000),
    false,
    "full lives",
  );
  flick(g, 19, 86, "burst");
  const v = g.view(15000);
  assert.equal(v.raid.hp, 0);
  assert.deepEqual(v.winners, [0, 1]);
  assert.deepEqual(v.scores, [5, 2]);
  assert.equal(v.raid.fizz, 0);
  assert.equal(v.raid.shots, 3);
  assert.equal(v.phase, "result");
});

test("a timeout counts as a miss but never burns the other player’s stocked fizz", () => {
  const g = new Match(2, "party", 0, claw);
  flick(g, 0, 5);
  flick(g, -19);
  assert.equal(g.raid.fizz, 2);
  const old = g.key;
  g.advance(55000);
  assert.equal(g.raid.hearts, 1);
  assert.equal(g.raid.fizz, 2);
  assert.equal(g.active, 1);
  assert.ok(!g.play(0, { type: "flick", turn: old, ...vector(0) }, 55001));
  g.advance(110000);
  assert.equal(g.phase, "result");
  assert.deepEqual(g.view(120000).winners, []);
});
test("Mend restores one life on a normal shot; misses and empty magazines both end a voyage", () => {
  const g = new Match(1, "boss", 0, claw);
  flick(g, 0, 5);
  flick(g, -19);
  flick(g, 19, 86, "mend");
  assert.equal(g.raid.hearts, 3);
  assert.equal(g.raid.fizz, 0);
  assert.equal(g.scores[0], 4);
  const loss = new Match(1, "boss", 0, claw);
  for (let i = 0; i < 3; i++) flick(loss, 0, 5);
  assert.equal(loss.phase, "result");
  assert.deepEqual(loss.view(20000).winners, []);
  const dry = new Match(1, "boss", 0, zest);
  for (const a of [0, 19, -19, 19, -19, 0, -19, 19]) flick(dry, a);
  assert.equal(dry.phase, "result");
  assert.equal(dry.raid.shots, 8);
  assert.ok(dry.raid.hearts > 0);
  assert.equal(dry.raid.hp, 9);
});
test("Boba pearl is solid except in Burst. Dragon scales reduce direct damage; bank shots get through.", () => {
  const g = new Match(1, "boss", 0, boba);
  flick(g, 18);
  flick(g, -18);
  const shot = flick(g, 0, 86, "burst");
  assert.equal(shot.trace.hit.damage, 4);
  assert.equal(g.raid.hp, 3);
  const d = new Match(1, "boss", 0, zest);
  flick(d);
  assert.equal(d.raid.hp, 14);
  const r = flick(d, 40, 100);
  assert.equal(r.trace.hit.bank, true);
  assert.equal(d.raid.hp, 10);
});

test("three distinct wins unlock Pearl Current, no overwriting a better card or credit on defeat", async () => {
  const sea = await import("../core/sea.js");
  assert.equal(typeof sea.logWin, "function");
  const file = sea.shelf("{not-json");
  assert.deepEqual(file, {});
  const fake = {
    phase: "result",
    winners: [],
    players: 1,
    layout: claw,
    raid: { hp: 2, shots: 3, hearts: 2, banks: 0 },
  };
  assert.equal(sea.logWin(file, fake), false);
  assert.deepEqual(file, {});
  const g = new Match(1, "boss", 0, claw);
  flick(g);
  flick(g, -19);
  flick(g, 19, 86, "burst");
  const s = { ...g.view(20000), players: 1 };
  assert.equal(sea.logWin(file, s), true);
  assert.equal(sea.logWin(file, s), false);
  assert.equal(
    sea.logWin(file, { ...s, raid: { ...s.raid, shots: 4 } }),
    false,
  );
  assert.equal(file.claw.shots, 3);
  assert.equal(sea.complete(file), false);
  sea.logWin(file, { ...s, layout: 10, raid: { ...s.raid, id: "boba" } });
  sea.logWin(file, { ...s, layout: 11, raid: { ...s.raid, id: "zest" } });
  assert.equal(sea.complete(sea.shelf(JSON.stringify(file))), true);
  assert.equal(
    sea.complete(sea.shelf('{"claw":{},"boba":{},"zest":{}}')),
    false,
  );
  const { restore, FOILS } = await import("../core/table.js");
  assert.equal(FOILS[4].name, "Pearl Current");
  assert.equal(restore('{"foil":4}', true).foil, 4);
  assert.equal(restore('{"foil":4}', false).foil, 0);
});

test("crew spotting is one optional marker per teammate per turn, never a shot", () => {
  const g = new Match(3, "party", 0, claw),
    s = g.view(0);
  const tip = { type: "spot", turn: g.key, x: 1.4, y: 2.7, seat: 0 };
  assert.equal(typeof g.spot, "function");
  for (const [seat, m] of [
    [0, tip],
    [1, { ...tip, turn: "wrong" }],
    [1, { ...tip, x: -0.01 }],
    [2, { ...tip, y: "2" }],
    [4, tip],
  ])
    assert.equal(g.spot(seat, m), null);
  assert.deepEqual(g.spot(1, tip), { seat: 1, x: 1.4, y: 2.7, turn: g.key });
  assert.equal(g.spot(1, tip), null);
  assert.deepEqual(g.view(0), s);
  g.play(0, { type: "flick", turn: g.key, ...vector(0) }, 0);
  assert.equal(g.spot(2, tip), null);
  g.advance(4000);
  assert.equal(g.spot(2, tip), null);
  flick(g, -19);
  assert.equal(g.spot(1, { ...tip, turn: g.key }).seat, 1);
  const classic = new Match(2, "party", 0);
  assert.equal(classic.spot(1, { ...tip, turn: classic.key }), null);
});
