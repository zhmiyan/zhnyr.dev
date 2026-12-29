import test from "node:test";
import assert from "node:assert/strict";
import { PROPS, SHOP } from "../core/shop.js";
import { Room } from "../core/room.js";

test("a shift needs two players; only the hider sees their disguise", () => {
  assert.equal(typeof Room, "function", "the round model exists");
  const r = new Room("SHOPTEST", "Till 01");
  r.join("a", 1000);
  assert.equal(r.view("a", 1000).phase, "waiting");
  r.join("b", 1000);
  assert.equal(r.view("a", 1000).phase, "hide");
  assert.equal(r.view("a", 1000).role, "hider");
  assert.ok(r.view("a", 1000).disguise);
  assert.equal(r.view("b", 1000).role, "hunter");
  assert.equal("disguise" in r.view("b", 1000), false);
  assert.throws(() => r.join("c", 1000), /full/i);
});

const pair = () => {
  const r = new Room("SHOPTEST", "Till 01");
  r.join("a", 0);
  r.join("b", 0);
  return r;
};
const shoot = (item) => {
  const v = [
    item.x - SHOP.spawn.x,
    item.base + item.h / 2 - SHOP.eye,
    item.z - SHOP.spawn.z,
  ];
  return { type: "tag", dir: v.map((n) => n / Math.hypot(...v)) };
};
test("the host can hide early; a correct dart wins once and rematch exchanges roles", () => {
  const r = pair(),
    p = PROPS.find((p) => p.id === "B2");
  r.act("a", { type: "choose", id: p.id }, 100);
  r.act("a", { type: "lock" }, 200);
  assert.equal(r.view("b", 200).seconds, 60);
  r.act("b", shoot(p), 300);
  r.act("b", shoot(p), 301);
  assert.equal(r.view("a", 301).result, "found");
  assert.equal(r.view("b", 301).darts, 2);
  r.act("a", { type: "again" }, 400);
  assert.equal(r.view("a", 400).phase, "result");
  r.act("b", { type: "again" }, 401);
  assert.equal(r.view("b", 401).role, "hider");
  assert.equal(r.view("a", 401).round, 2);
});
test("automatic hiding, two area-only meows and the sixty-second deadline use the server clock", () => {
  const r = pair();
  r.step(12000);
  assert.equal(r.phase, "hunt");
  r.step(31999);
  assert.equal(r.view("b", 31999).hint, null);
  r.step(32000);
  const h = r.view("b", 32000).hint;
  assert.equal(h.n, 1);
  assert.ok(h.zone);
  assert.equal(h.id, undefined);
  r.step(52000);
  assert.equal(r.view("b", 52000).hint.n, 2);
  r.act("b", { type: "tag", dir: [0, 1, 0] }, 72000);
  assert.equal(r.view("b", 72000).result, "survived");
  assert.equal(r.darts, 3);
});
test("only the hunter can spend valid darts; three misses end the shift", () => {
  const r = pair();
  r.act("a", { type: "choose", id: "A2" }, 0);
  r.act("a", { type: "lock" }, 0);
  for (const [id, m] of [
    ["a", { type: "tag", dir: [0, 1, 0] }],
    ["b", { type: "tag", dir: [0, 1, 0] }], // ceiling (not a product)
    ["b", { type: "tag", dir: [0, 0, 0] }],
    ["b", { type: "tag", dir: [null, 1, 0] }],
  ])
    r.act(id, m, 100);
  assert.equal(r.darts, 3);
  for (const t of [100, 800, 1500])
    r.act("b", shoot(PROPS.find((p) => p.id === "B1")), t);
  assert.equal(r.view("a", 1500).result, "out");
  assert.equal(r.darts, 0);
});
test("disguise hops have a tell and cooldown; leaving restores an empty waiting seat", () => {
  const r = pair();
  r.act("a", { type: "choose", id: "A1" }, 0);
  r.act("a", { type: "lock" }, 1);
  r.act("b", { type: "choose", id: "C4" }, 10);
  assert.equal(r.view("a", 10).disguise, "A1");
  r.act("a", { type: "choose", id: "C2" }, 20);
  assert.equal(r.view("b", 20).wobble, "C2");
  r.act("a", { type: "choose", id: "B2" }, 40);
  assert.equal(r.view("a", 40).disguise, "C2");
  r.step(1300);
  assert.equal(r.view("b", 1300).wobble, null);
  r.leave("b");
  assert.deepEqual(r.view("a", 1500), {
    id: "SHOPTEST",
    name: "Till 01",
    map: "mart",
    round: 0,
    phase: "waiting",
    players: 1,
  });
});
