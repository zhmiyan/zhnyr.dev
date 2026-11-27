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
