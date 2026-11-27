import test from "node:test";
import assert from "node:assert/strict";
import { fresh } from "../domain/progress.js";
import { district as d } from "../shared/world.js";
import { Expedition } from "../domain/expedition.js";
function crew(mode = "solo", write = () => {}) {
  const e = new Expedition(d, mode, write);
  const a = e.add("guest-a", fresh());
  if (mode === "crew") {
    e.add("guest-b", fresh());
    e.act(a, "launch", 0);
  }
  return [e, a];
}
test("a full chapter requires recovery, return, earned upgrades and no repeat reward", () => {
  assert.equal(typeof Expedition, "function");
  const [e, a] = crew();
  const p = e.players.get(a);
  for (const q of d.requests) {
    if (q.lens > 1) {
      assert.equal(e.act(a, "interact", 1).ok, false);
      assert.ok(e.act(a, "upgrade", 2).ok);
    }
    assert.ok(e.act(a, "interact", 3).ok);
    assert.equal(e.act(a, "interact", 4).ok, false);
    p.pos = [...q.at];
    assert.ok(e.act(a, "interact", 5).ok);
    assert.equal(e.act(a, "interact", 6).ok, false);
    p.pos = [...d.dock];
    assert.ok(e.act(a, "interact", 7).ok);
  }
  assert.equal(p.profile.completed.length, 3);
  assert.equal(p.profile.pearls, 8);
  assert.equal(p.profile.lens, 3);
  assert.equal(e.view(a, 10).chapterDone, true);
  assert.equal(e.act(a, "interact", 11).ok, false);
});
test("crew shares turn-in exactly once; failed save keeps cargo, disconnect returns it", () => {
  let fail = true;
  let wrote = 0;
  const [e, a] = crew("crew", (rows) => {
    if (fail) throw Error("temporarily offline");
    wrote += rows.length;
  });
  const b = [...e.players.keys()][1];
  e.act(a, "interact", 1);
  e.players.get(a).pos = [...d.requests[0].at];
  e.act(a, "interact", 2);
  e.players.get(a).pos = [...d.dock];
  assert.throws(() => e.act(a, "interact", 3));
  assert.equal(e.carrier, a);
  assert.deepEqual(e.players.get(b).profile.completed, []);
  fail = false;
  e.act(a, "interact", 4);
  assert.equal(wrote, 2);
  assert.equal(e.players.get(b).profile.pearls, 3);
  e.act(a, "upgrade", 5);
  e.act(a, "interact", 6);
  e.players.get(b).pos = [...d.requests[1].at];
  e.act(b, "interact", 7);
  assert.equal(e.carrier, b);
  e.leave(b);
  assert.equal(e.carrier, null);
  assert.equal(e.quest.id, d.requests[1].id);
});
test("air pocket refills, depleted air rescues without losing banked journal, beacon expires", () => {
  const [e, a] = crew();
  const p = e.players.get(a);
  p.air = 20;
  p.pos = [...d.pockets[0].at];
  e.tick(0.05, 10);
  assert.ok(p.air > 20);
  e.act(a, "interact", 20);
  p.pos = [0, -5, -1];
  p.air = 0.01;
  e.act(a, "ping", 30);
  assert.ok(e.view(a, 30).beacon);
  e.tick(0.05, 100);
  assert.deepEqual(p.pos, d.dock);
  assert.equal(p.air, 100);
  assert.equal(e.view(a, 12000).beacon, null);
});
