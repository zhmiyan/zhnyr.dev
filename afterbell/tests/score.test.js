import test from "node:test";
import assert from "node:assert/strict";
import { newShift, newCrew, tick, tickCrew } from "../game/shift.js";
import { hurt } from "../game/combat.js";
import { stationFor, gate } from "../game/station.js";

const run = (s, n, input = {}) => {
  for (let i = 0; i < n; i++) tick(s, input);
};
const wave = (s) => {
  s.rings = [{ id: ++s.serial, r: Math.hypot(s.p.x, s.p.z), spent: false }];
};

test("a caught note scores, links a chain and nothing is paid for walking through a ring", () => {
  const s = newShift();
  wave(s);
  run(s, 1);
  assert.equal(s.score, 0);
  tick(s, { dash: true });
  assert.equal(s.score, 100);
  assert.equal(s.chain, 1);
  assert.equal(s.bestChain, 1);
});

test("the multiplier steps up after four links and a hurt keeper breaks it", () => {
  const s = newShift();
  s.spawn = 100;
  const bug = (id) => ({
    id,
    kind: "ink",
    hp: 1,
    x: s.p.x + 1,
    z: s.p.z,
    mode: "rest",
    t: 9,
    aimX: 0,
    aimZ: 1,
  });
  const points = [];
  for (let i = 0; i < 6; i++) {
    s.enemies = [bug(20 + i)];
    const before = s.score;
    tick(s, { swing: true });
    run(s, 24);
    points.push(s.score - before);
    s.p.rest = 0;
  }
  assert.deepEqual(points, [50, 50, 50, 50, 100, 100]);
  assert.equal(s.chain, 6);
  hurt(s, s.p);
  assert.equal(s.chain, 0);
  assert.equal(s.bestChain, 6);
});

test("an idle chain expires after nine seconds of play, not while a menu holds the clock", () => {
  const s = newShift();
  s.spawn = 100;
  s.nextRing = 1000;
  wave(s);
  tick(s, { dash: true });
  assert.equal(s.chain, 1);
  s.phase = "shop";
  run(s, 700);
  assert.equal(s.chain, 1);
  s.phase = "play";
  run(s, 530);
  assert.equal(s.chain, 1);
  run(s, 20);
  assert.equal(s.chain, 0);
});

test("bells pay once with the multiplier; boarding adds a flat finish bonus and a time bonus", () => {
  const s = newShift();
  s.spawn = 100;
  const [first, ...rest] = stationFor(s.line).route;
  s.chain = 4;
  s.chainLeft = 5;
  s.note = true;
  Object.assign(s.p, first);
  tick(s);
  assert.equal(s.score, 500);
  assert.equal(s.chain, 5);
  s.phase = "boarding";
  s.lit = rest.length + 1;
  s.train = 1;
  Object.assign(s.p, gate);
  s.clock = stationFor(s.line).par;
  const before = s.score;
  tick(s);
  assert.equal(s.phase, "won");
  assert.equal(s.result.board, 500);
  assert.equal(s.result.time, stationFor(s.line).par * 10);
  assert.equal(s.score, before + 500 + stationFor(s.line).par * 10);
});

test("a crew shares one score and a hit on either keeper ends the shared chain", () => {
  const s = newCrew("mothline", [{ slot: 1 }, { slot: 2 }]);
  s.spawn = 100;
  s.chain = 8;
  s.chainLeft = 4;
  hurt(s, s.crew[1].p);
  assert.equal(s.chain, 0);
  s.rings = [
    { id: 1, r: Math.hypot(s.crew[1].p.x, s.crew[1].p.z), spent: false },
  ];
  tickCrew(s, {});
  tickCrew(s, { 2: { dash: true } });
  assert.equal(s.score, 100);
});
test("only the first six normal defeats per leg earn points, without stopping drops", async () => {
  const { hit } = await import("../game/combat.js");
  const s = newShift();
  const kill = () => hit(s, { kind: "ink", x: 2, z: 1, hp: 1 }, s.p);
  for (let i = 0; i < 6; i++) kill();
  const capped = s.score;
  kill();
  assert.equal(s.score, capped);
  assert.equal(s.drops.length, 7);
  s.note = true;
  Object.assign(s.p, stationFor(s.line).route[0]);
  tick(s);
  const afterBell = s.score;
  kill();
  assert.ok(s.score > afterBell);
});
