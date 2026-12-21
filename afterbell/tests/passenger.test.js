import assert from "node:assert/strict";
import test from "node:test";
import { newCrew, seatView } from "../game/shift.js";
import { stationFor, dist } from "../game/station.js";
import * as models from "../client/models.js";

test("a lone stray becomes a travelling passenger beside the right keeper, then boards", async () => {
  const { passengerPose } = await import("../client/passenger.js");
  const s = newCrew("apricot", [{ slot: 1 }, { slot: 3 }]);
  const view = () => seatView(s, 1),
    spot = stationFor(s.line).stray;
  const wait = passengerPose(view());
  assert.equal(wait.mode, "waiting");
  assert.equal(dist(wait, spot), 0);
  s.rescue.lead = 3;
  const guest = s.crew[1].p;
  guest.x = 6;
  guest.z = -1;
  const walk = passengerPose(view());
  assert.equal(walk.mode, "following");
  assert.ok(dist(guest, walk) < 1.35);
  assert.ok(dist(guest, walk) > 0.6);
  assert.deepEqual(passengerPose(seatView(s, 3)), walk);
  s.rescue.safe = true;
  s.crew.pop();
  assert.ok(Number.isFinite(passengerPose(view()).x));
  s.phase = "boarding";
  assert.equal(passengerPose(view()).mode, "riding");
  s.rescue.safe = false;
  assert.equal(passengerPose(view()), null);
});

test("one pooled kitten changes coat and neckerchief between stops", () => {
  assert.equal(typeof models.makePassenger, "function");
  const cat = models.makePassenger();
  for (const id of ["apricot", "mothline", "moonrail"]) {
    const { stray } = stationFor(id);
    cat.dress(stray);
    assert.equal(cat.head.material.color.getHex(), stray.coat);
    assert.equal(cat.bib.material.color.getHex(), stray.bib);
  }
});
