import test from "node:test";
import assert from "node:assert/strict";
import { newShift, tick } from "../game/shift.js";
import * as stations from "../game/station.js";
import { guide } from "../game/guide.js";
test("two sources alternate at Chime Exchange; Glassroof has a quick echo, different bell route and a connection to the pier", () => {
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
  assert.equal(stations.nextLine("glassroof"), "pier");
  assert.equal(stations.nextLine("pier"), "moonrail");
  assert.equal(stations.nextLine("moonrail"), null);
  assert.ok(stations.stationFor("glassroof").beats[0] < 1.2);
});
test("Lantern Pier rotates three clocks, resets waves and requires a fourth note, not a boss kill", async () => {
  const { choose } = await import("../game/shift.js");
  const { leaveShop } = await import("../game/fares.js");
  const s = newShift({ line: "pier" }),
    level = stations.stationFor(s.line);
  assert.equal(level.route.length, 4);
  assert.equal(level.route[3].mark, "IV");
  for (let i = 0; i < 3; i++) {
    s.nextRing = 0;
    tick(s);
  }
  assert.equal(new Set(s.rings.map((r) => r.x)).size, 3);
  for (const [i, b] of level.route.entries()) {
    assert.equal(s.phase, "play");
    assert.equal(s.waveIndex, 0);
    if (i === 3) {
      tick(s);
      assert.equal(s.enemies[0].kind, "regent");
    }
    s.p.x = b.x;
    s.p.z = b.z;
    s.note = true;
    tick(s);
    if (i === 0) assert.ok(choose(s, "stride"));
    if (i === 1) assert.ok(leaveShop(s));
  }
  assert.equal(s.phase, "boarding");
  assert.equal(s.swats, 0);
  assert.equal(s.enemies.length, 0);
  Object.assign(s.p, stations.gate);
  for (let i = 0; i < 65; i++) tick(s);
  assert.equal(s.phase, "won");
});
test("Moonrail clocks clear the starting keeper and its head marker", () => {
  const s = newShift({ line: "moonrail" });
  assert.ok(
    stations
      .stationFor(s.line)
      .sources.every((c) => stations.dist(s.p, c) > 2.5),
  );
});
