import test from "node:test";
import assert from "node:assert/strict";
import { district, validate } from "../shared/world.js";
import { Expedition } from "../domain/expedition.js";
import { fresh } from "../domain/progress.js";
test("a new request is playable by data alone; a keepsake cannot be taken through an intervening surface", () => {
  const q = {
    ...district.requests[0],
    id: "test/locket",
    name: "An added locket",
    at: [0, -4, 1],
    after: null,
  };
  const d = validate({
    ...district,
    id: "test",
    requests: [q],
    solids: [
      { id: "partition", kind: "rib", at: [0, -4, 1.75], size: [2, 2, 0.12] },
    ],
  });
  const e = new Expedition(d, "solo", () => {}),
    id = e.add("local", fresh());
  assert.ok(e.act(id, "interact", 0).ok);
  const p = e.players.get(id);
  p.pos = [0, -4, 2.5];
  assert.ok(!e.act(id, "interact", 5).ok, "no collection through the wall");
  p.pos = [0, -4, 0.2];
  assert.ok(e.act(id, "interact", 10).ok);
  p.pos = d.dock.slice();
  assert.ok(e.act(id, "interact", 15).ok);
  assert.deepEqual(p.profile.completed, ["test/locket"]);
});
