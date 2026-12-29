import test from "node:test";
import assert from "node:assert/strict";
import { Room } from "../core/room.js";
import { byId, SHOP } from "../core/shop.js";
function start() {
  const room = new Room("t", "t", () => 0);
  room.join("p", 0);
  room.join("h", 0);
  room.act("p", { type: "lock" }, 0);
  return room;
}
function aimAt(id) {
  const p = byId(id),
    v = [p.x, p.base + p.h / 2 - SHOP.eye, p.z - SHOP.spawn.z];
  return v.map((n) => n / Math.hypot(...v));
}
test("prop sees look direction, zoom, product in the sights and misses as they happen", () => {
  const r = start(),
    dir = aimAt("B2");
  r.act(
    "h",
    {
      type: "move",
      side: 0,
      front: 0,
      yaw: Math.atan2(-dir[0], -dir[2]),
      pitch: Math.asin(dir[1]),
      zoom: true,
    },
    10,
  );
  const a = r.view("p", 10);
  assert.equal(a.pitch, Math.asin(dir[1]));
  assert.equal(a.zoom, true);
  assert.equal(a.aim, "B2");
  assert.equal(a.shot, null);
  r.act("h", { type: "tag", dir }, 20);
  const b = r.view("p", 20);
  assert.equal(b.darts, 2);
  assert.equal(b.shot, "B2");
  assert.equal("shot" in r.view("h", 20), false);
  r.act(
    "h",
    { type: "move", side: 0, front: 0, yaw: 0, pitch: 12, zoom: "yes" },
    30,
  );
  assert.equal(r.view("p", 30).zoom, false);
  assert.equal(r.view("p", 30).pitch, 1.02);
  assert.equal(r.view("p", 30).aim, null);
  assert.equal(r.view("p", 2000).shot, null);
});

test("a fake is indistinguishable from a hop; it costs no move and can bait a real dart", () => {
  const bluff = start(),
    hop = start();
  for (const [r, type] of [
    [bluff, "bluff"],
    [hop, "choose"],
  ])
    r.act("p", { type, id: "B2" }, 10);
  assert.deepEqual(bluff.view("h", 15), hop.view("h", 15));
  assert.equal(bluff.view("p", 15).hopIn, 0);
  assert.equal(bluff.view("p", 15).disguise, "A1");
  assert.equal(bluff.view("p", 15).bluffIn, 12);
  assert.equal(bluff.view("h", 1000).wobble, null);
  bluff.act("p", { type: "bluff", id: "B3" }, 1200);
  assert.equal(bluff.view("h", 1201).wobble, null);
  bluff.act("h", { type: "tag", dir: aimAt("B2") }, 1300);
  assert.equal(bluff.view("p", 1300).fooled, 1);
  assert.equal("fooled" in bluff.view("h", 1300), false);
  bluff.act("h", { type: "tag", dir: aimAt("B2") }, 1800);
  assert.equal(bluff.view("p", 1800).fooled, 1);
  bluff.act("p", { type: "choose", id: "B2" }, 2100);
  assert.equal(bluff.view("p", 2100).hopIn, 6);
  bluff.act("p", { type: "bluff", id: "B2" }, 13000);
  bluff.act("h", { type: "bluff", id: "C1" }, 13000);
  assert.equal(bluff.view("p", 13000).bluffIn, 0);
  assert.equal(bluff.view("h", 13000).wobble, null);
  bluff.act("p", { type: "bluff", id: "C4" }, 13001);
  assert.equal(bluff.view("h", 13002).wobble, "C4");
  bluff.act("h", { type: "tag", dir: aimAt("B2") }, 14000);
  assert.equal(bluff.view("h", 14000).fooled, 1);
  assert.equal(bluff.result, "found");
  for (const id of ["h", "p"]) bluff.act(id, { type: "again" }, 15000);
  assert.equal(bluff.view("h", 15000).bluffIn, 0);
  assert.equal(bluff.view("h", 15000).fooled, 0);
});

test("bluffing mid-hop never erases a real wobble", () => {
  const r = start();
  r.act("p", { type: "choose", id: "B1" }, 10);
  r.act("p", { type: "bluff", id: "C1" }, 100);
  const v = r.view("h", 101);
  assert.equal(v.wobble, "C1");
  assert.equal(v.echo, "B1");
  assert.equal(r.view("h", 920).echo, null);
});
