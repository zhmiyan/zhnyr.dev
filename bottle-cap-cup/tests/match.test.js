import test from "node:test";
import assert from "node:assert/strict";
import { boot, simulate } from "../core/physics.js";
import { R, W, H, score, TABLES } from "../core/table.js";
import { Match } from "../core/match.js";
await boot();
test("solo takes no partner: a fair flick wins; misses give exactly three attempts", () => {
  assert.equal(typeof Match, "function");
  const a = new Match(1, "solo", 0);
  assert.ok(a.play(0, { type: "flick", turn: a.key, x: 0, y: -0.72 }, 10));
  assert.equal(a.phase, "rolling");
  a.advance(10000);
  assert.equal(a.phase, "result");
  assert.ok(a.view(10000).scores[0] > 0);
  const b = new Match(1, "solo", 0);
  for (let i = 0; i < 3; i++) {
    assert.ok(
      b.play(0, { type: "flick", turn: b.key, x: 0, y: 0.05 }, 10000 * i),
    );
    b.advance(10000 * i + 9000);
  }
  assert.equal(b.phase, "result");
  assert.equal(b.scores[0], 0);
});
test("party alternates turns; no second flick, out-of-turn input or stale command consumes a turn", () => {
  const g = new Match(2, "party", 0);
  const turn = g.key;
  assert.ok(!g.play(1, { type: "hold", turn }, 0));
  assert.ok(!g.play(0, { type: "flick", turn, x: 999, y: 1 }, 0));
  assert.ok(g.play(0, { type: "flick", turn, x: 0.3, y: -0.3 }, 1));
  assert.ok(!g.play(0, { type: "flick", turn, x: 0, y: -1 }, 4));
  g.advance(4999);
  assert.equal(g.active, 1);
  assert.ok(!g.play(1, { type: "hold", turn }, 5000));
  for (let i = 1; i < 6; i++)
    assert.ok(g.play(g.active, { type: "hold", turn: g.key }, 5500 + i));
  assert.equal(g.phase, "result");
  assert.deepEqual(g.used, [3, 3]);
});
test("a timed-out party turn passes; solo has no clock; score ties use distance", () => {
  const g = new Match(3, "party", 10);
  g.advance(50010);
  assert.equal(g.active, 1);
  const solo = new Match(1, "solo", 0);
  solo.advance(900000);
  assert.equal(solo.used[0], 0);
  const game = new Match(2, "party", 0);
  game.caps = [
    [3.6, 1.95],
    [3.8, 1.95],
  ];
  for (let i = 0; i < 6; i++)
    game.play(game.active, { type: "hold", turn: game.key }, i + 1);
  assert.deepEqual(game.view(10).winners, [0]);
});
test("caps can knock each other, bank off a rail, and collide with the mug", () => {
  const hit = simulate(
    [
      [3.6, 4],
      [3.6, 2],
    ],
    0,
    { x: 0, y: -0.8 },
  );
  assert.ok(Math.abs(hit.end[1][1] - 2) > 0.35);
  const rail = simulate([[0.65, 6]], 0, { x: -0.9, y: 0 });
  assert.ok(rail.end[0][0] > 0.65);
  assert.ok(
    rail.frames.every(
      ([x, y]) =>
        x >= R - 0.025 &&
        x <= W - R + 0.025 &&
        y >= R - 0.025 &&
        y <= H - R + 0.025,
    ),
  );
  const mug = TABLES[0].obstacles[0];
  const t = simulate([[mug.x, mug.y + 1.6]], 0, { x: 0, y: -0.65 });
  assert.ok(t.end[0][1] > mug.y + 1.2);
  assert.equal(score([0, 0]), 0);
});
