import test from "node:test";
import assert from "node:assert/strict";
import { newShift, tick } from "../game/shift.js";
import * as stations from "../game/station.js";
import { guide } from "../game/guide.js";
test("two sources alternate at Chime Exchange; Glassroof has a quick echo, different bell route and a terminus", () => {
  const s = newShift({ line: "exchange" });
  assert.equal(s.line, "exchange");
  const spec = stations.stationFor(s.line);
  assert.equal(spec.sources.length, 2);
  const launch = () => {
    s.nextRing = 0;
    tick(s, {});
    return s.rings.at(-1);
  };
  const a = launch(),
    b = launch();
  assert.notEqual(a.x, b.x);
  s.note = true;
  assert.match(guide(s).text, /Ticket Arch/);
  assert.equal(stations.nextLine("mothline"), "exchange");
  assert.equal(stations.nextLine("exchange"), "glassroof");
  assert.equal(stations.nextLine("glassroof"), null);
  assert.ok(stations.stationFor("glassroof").beats[0] < 1.2);
});
