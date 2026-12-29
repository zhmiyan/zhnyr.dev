import test from "node:test";
import assert from "node:assert/strict";
import * as stock from "../core/shop.js";
import { walk, pick } from "../core/space.js";
import { Room } from "../core/room.js";
import { soloHunt } from "../core/solo.js";

// Flood from the entrance using actual collision and count only reachable shots.
test("three distinct floor plans, every product taggable, all aisles connected", () => {
  assert.deepEqual(
    stock.SHOPS?.map((s) => s.id),
    ["mart", "lantern", "polar"],
  );
  const layouts = new Set();
  for (const shop of stock.SHOPS) {
    assert.equal(shop.props.length, 12);
    assert.equal(shop.byId("B3").zone, shop.stands[1].name);
    const clear = (x, z) =>
      Math.max(Math.abs(x), Math.abs(z)) < stock.SHOP.half - 0.22 &&
      shop.solids.every(
        (s) =>
          Math.abs(x - s.x) > s.w / 2 + 0.22 ||
          Math.abs(z - s.z) > s.d / 2 + 0.22,
      );
    assert.ok(clear(shop.spawn.x, shop.spawn.z));
    layouts.add(shop.props.map((p) => [p.x, p.z].join(":")).join());
    for (const [i, a] of shop.solids.entries())
      for (const b of shop.solids.slice(i + 1)) {
        assert.ok(
          Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 0.001 ||
            Math.abs(a.z - b.z) >= (a.d + b.d) / 2 - 0.001,
          `${shop.id} ${a.id} overlaps ${b.id}`,
        );
      }
    const start = shop.spawn,
      queue = [start],
      seen = new Set(),
      tagged = new Set();
    for (const pos of queue) {
      const key = [pos.x.toFixed(2), pos.z.toFixed(2)].join();
      if (seen.has(key)) continue;
      seen.add(key);
      assert.ok(clear(pos.x, pos.z), `${shop.id} collision ${key}`);
      for (const p of shop.props) {
        if (tagged.has(p.id)) continue;
        const d = [p.x - pos.x, p.base + p.h / 2 - stock.SHOP.eye, p.z - pos.z];
        if (
          Math.hypot(...d) < 2.4 &&
          pick(
            pos,
            d.map((v) => v / Math.hypot(...d)),
            null,
            shop,
          ) === p.id
        )
          tagged.add(p.id);
      }
      for (const [side, front] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ])
        queue.push(walk(pos, { side, front, yaw: 0 }, 0.2 / 3.4, shop));
    }
    assert.deepEqual(tagged, new Set(shop.props.map((p) => p.id)), shop.name);
  }
  assert.equal(layouts.size, 3);
  assert.equal(stock.getShop("__proto__").id, "mart");
});

test("the same shop drives solo clues, concurrent rooms, darts and swapped shifts", () => {
  for (const shop of stock.SHOPS) {
    const room = new Room("id", "test", () => 5, shop.id);
    room.join("a", 0);
    room.join("b", 0);
    room.act("a", { type: "lock" }, 0);
    assert.equal(room.view("b", 0).map, shop.id);
    const tick = soloHunt(0, 1, () => 5, shop.id);
    assert.equal(tick(0).map, shop.id);
    assert.equal(tick(0).hint.zone, shop.stands[1].name);
    room.step(20000);
    assert.equal(room.view("b", 20000).hint.zone, shop.stands[1].name);
    const p = shop.props.find((p) => {
      const d = [p.x, p.base + p.h / 2 - stock.SHOP.eye, p.z - shop.spawn.z];
      return pick(shop.spawn, d, null, shop) === p.id;
    });
    assert.ok(p);
    const d = [p.x, p.base + p.h / 2 - stock.SHOP.eye, p.z - shop.spawn.z];
    room.act("a", { type: "choose", id: p.id }, 20100);
    room.act(
      "b",
      { type: "tag", dir: d.map((v) => v / Math.hypot(...d)) },
      20200,
    );
    assert.equal(room.result, "found");
    for (const seat of room.seats) room.act(seat, { type: "again" }, 20300);
    assert.equal(room.view("b", 20300).map, shop.id);
  }
});
