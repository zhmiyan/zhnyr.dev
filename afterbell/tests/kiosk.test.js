import test from "node:test";
import assert from "node:assert/strict";
import { newShift } from "../game/shift.js";
import * as store from "../game/fares.js";
test("kiosk purchases require the right phase and price; repeat purchase cannot spend twice", () => {
  const s = newShift();
  assert.equal(typeof store.buy, "function");
  s.fares = 4;
  assert.equal(store.buy(s, "tempo"), false);
  s.phase = "shop";
  assert.equal(store.buy(s, "unknown"), false);
  assert.equal(store.buy(s, "tempo"), true);
  assert.equal(s.fares, 1);
  assert.ok(s.p.stats.recovery < 0.43);
  assert.equal(store.buy(s, "tempo"), false);
  assert.equal(store.buy(s, "stride"), false);
  assert.equal(s.fares, 1);
  assert.ok(store.leaveShop(s));
});
test("the shop can continue a shift when only owned or unaffordable tools remain, not after every purchase", () => {
  const s = newShift();
  s.phase = "shop";
  s.fares = 5;
  assert.equal(store.buy(s, "tempo"), true); // two fares left: exactly enough for Safety whistle
  assert.equal(typeof store.canAffordAnother, "function");
  assert.equal(store.canAffordAnother(s), true);
  assert.equal(store.buy(s, "ward"), true);
  assert.equal(store.canAffordAnother(s), false);
  s.fares = 2;
  assert.equal(store.canAffordAnother(s), false, "the two-fare tool is owned");
  assert.equal(store.buy(s, "ward"), false);
  assert.equal(s.fares, 2);
});
