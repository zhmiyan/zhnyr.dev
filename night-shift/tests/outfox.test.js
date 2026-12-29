import test from "node:test";
import assert from "node:assert/strict";
import { soloHide } from "../core/outfox.js";
import { RULES } from "../core/room.js";
import { SHOPS } from "../core/shop.js";

const choose = (id) => ({ type: "choose", id });
const lock = { type: "lock" };

test("Outfox Miso opens the private ledger and lets the player lock early", () => {
  const tick = soloHide(100, 4, () => 0);
  const ledger = tick(100);
  assert.equal(ledger.id, "outfox");
  assert.equal(ledger.name, "Outfox Miso");
  assert.equal(ledger.players, 1);
  assert.equal(ledger.round, 4);
  assert.equal(ledger.role, "hider");
  assert.equal(ledger.phase, "hide");
  assert.equal(ledger.disguise, "A1");
  assert.equal(tick(200, choose("B3")).disguise, "B3");
  const hunt = tick(350, lock);
  assert.equal(hunt.phase, "hunt");
  assert.equal(hunt.seconds, RULES.huntMs / 1000);
  assert.equal(hunt.wobble, null);
  assert.equal(hunt.disguise, "B3");
});

test("pause freezes hiding, the chase and hop cooldown; ignores menu input", () => {
  const tick = soloHide(0, 1, () => 0);
  const paused = tick(100, { type: "pause" });
  assert.deepEqual(tick(50000, lock), paused);
  assert.deepEqual(tick(50100, { type: "resume" }), paused);
  assert.equal(tick(50000 + RULES.hideMs).phase, "hunt");
  tick(63000, choose("B1"));
  const chase = tick(63200, { type: "pause" });
  assert.equal(chase.wobble, "B1");
  assert.deepEqual(tick(80000, choose("C3")), chase);
  assert.deepEqual(tick(103200, { type: "resume" }), chase);
  assert.equal(tick(104000).wobble, null);
  assert.equal(tick(104000).hopIn, 5);
});

test("Miso patrols each layout the same way at any frame rate, blind to the chosen disguise", () => {
  for (const shop of SHOPS) {
    const a = soloHide(0, 1, () => 0, shop.id);
    const b = soloHide(0, 1, () => 0, shop.id);
    b(0, choose("C4"));
    const start = a(37, lock);
    b(37, lock);
    assert.equal(start.map, shop.id);
    let distance = 0,
      turns = 0,
      last = start.position;
    for (let t = 137; t < 8000; t += 100) {
      const { position: p, darts } = a(t);
      const step = Math.hypot(p.x - last.x, p.z - last.z);
      assert.ok(step <= 0.35, "walk, don't teleport");
      distance += step;
      turns += Math.abs(Math.sin(p.yaw - last.yaw));
      last = p;
      assert.equal(darts, RULES.darts);
    }
    assert.ok(distance > 3, `patrol more than one spot in ${shop.name}`);
    assert.ok(turns > 1, `look around in ${shop.name}`);
    assert.deepEqual(a(8000).position, b(8000).position);
  }
});

test("a visible bluff draws the same deliberate shot as a real hop", () => {
  const bait = soloHide(0, 1, () => 0);
  const hop = soloHide(0, 1, () => 0);
  bait(0, lock);
  hop(0, lock);
  bait(100, { type: "bluff", id: "B2" });
  hop(100, choose("B2"));
  for (const t of [700, 1700]) {
    const v = bait(t);
    assert.equal(v.aim, "B2");
    assert.equal(v.zoom, true);
    assert.ok(v.pitch < 0);
    assert.equal(v.darts, RULES.darts, "give the player time to react");
    assert.deepEqual(v.position, hop(t).position);
  }
  const miss = bait(3200);
  assert.equal(miss.shot, "B2");
  assert.equal(miss.darts, RULES.darts - 1);
  assert.equal(miss.disguise, "A1");
  assert.equal(miss.fooled, 1);
  assert.equal(miss.phase, "hunt");
  assert.equal(hop(3200).result, "found");
});

test("hopping behind Miso or behind cover doesn't betray the new spot", () => {
  for (const [map, t, id] of [
    ["mart", 2500, "C4"],
    ["lantern", 0, "B2"],
  ]) {
    const hop = soloHide(0, 1, () => 0, map);
    const stay = soloHide(0, 1, () => 0, map);
    hop(0, lock);
    stay(0, lock);
    assert.equal(hop(t, choose(id)).wobble, id);
    const next = hop(t + 3000);
    assert.equal(next.darts, RULES.darts);
    assert.deepEqual(next.position, stay(t + 3000).position);
  }
});

test("Miso spaces out guesses, acting on each meow without retrying a miss", () => {
  for (const shop of SHOPS) {
    const tick = soloHide(0, 1, () => 0, shop.id);
    tick(0, choose("C4"));
    let v = tick(0, lock),
      held = 0;
    const shots = new Set();
    for (let t = 100; t <= RULES.huntMs && v.phase === "hunt"; t += 100) {
      const before = v;
      v = tick(t);
      if (v.darts < before.darts) {
        assert.ok(held >= 1500, `telegraph ${v.shot} in ${shop.name}`);
        assert.equal(before.aim, v.shot);
        assert.equal(shots.size, Math.floor(t / RULES.meowMs));
        if (v.hint) assert.equal(shop.byId(v.shot).zone, v.hint.zone);
        shots.add(v.shot);
      }
      held = v.zoom && v.aim === before.aim ? held + 100 : 0;
    }
    assert.equal(shots.size, RULES.darts, shop.name);
    assert.equal(v.result, "out");
  }
});

test("a suspended tab resolves the same final shot and freezes the receipt", () => {
  const play = () => {
    const tick = soloHide(0, 2, () => 0);
    tick(30, lock);
    tick(100, choose("B2"));
    return tick;
  };
  const tick = play();
  const receipt = tick(2900);
  assert.equal(receipt.result, "found");
  assert.equal(receipt.shot, "B2");
  assert.deepEqual(play()(1e12), receipt);
  assert.deepEqual(tick(1e12, { type: "again" }), receipt);
});

test("the hider can divert a lined-up dart to a neighboring decoy", () => {
  const tick = soloHide(0, 1, () => 0);
  tick(0, lock);
  let t = 0;
  while (t < RULES.meowMs && !tick(t).zoom) t += 100;
  assert.equal(tick(t).aim, "A1");
  tick(t + 400, { type: "bluff", id: "A2" });
  const v = tick(t + 3500);
  assert.equal(v.shot, "A2");
  assert.equal(v.fooled, 1);
  assert.equal(v.phase, "hunt");
});
