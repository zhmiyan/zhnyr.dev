import test from "node:test";
import assert from "node:assert/strict";
import { dist, gate, stationFor } from "../game/station.js";
import { newShift, newCrew, choose, tick } from "../game/shift.js";
import { guide } from "../game/guide.js";
import { leaveShop } from "../game/fares.js";

for (const [line, name, cat, bells] of [
  ["kite", "Kite Market", "Bobbin", 4],
  ["crown", "Crown Observatory", "Orbit", 5],
  ["theatre", "Roseglass Theatre", "Purl", 4],
  ["cloudpost", "Cloudpost Office", "Smudge", 4],
  ["lilypond", "Lilypond Landing", "Dew", 4],
  ["grove", "Glimmer Grove", "Clover", 4],
]) {
  test(`${name} leaves room between the rescue, clocks, bells and crew`, () => {
    const level = stationFor(line);
    assert.equal(level.name, name);
    assert.equal(level.stray.name, cat);
    assert.equal(level.route.length, bells);
    assert.ok(level.waves.flat().includes("halo"));
    const crew = newCrew(
      line,
      [1, 2, 3, 4].map((slot) => ({ slot })),
    );
    const occupied = [gate, newShift({ line }).p, ...crew.crew.map((a) => a.p)];
    for (const spot of [...level.route, ...level.sources, level.stray]) {
      assert.ok(
        occupied.every((p) => dist(spot, p) > 2.3),
        JSON.stringify(spot),
      );
      occupied.push(spot);
    }
  });

  test(`${name}: rescue ${cat} and board on Last Call without fighting`, () => {
    const s = newShift({ line, rule: "lastcall" });
    assert.equal(s.line, line);
    const { stray } = stationFor(line);
    let boss;
    // Follow the same cues as a player, including the first detour. No teleports or forced spawns.
    for (let frame = 0; frame < s.deadline * 60; frame++) {
      if (s.phase === "choice") choose(s, "milk");
      if (s.phase === "shop") leaveShop(s);
      if (!["play", "boarding"].includes(s.phase)) break;
      const { target, timing } = guide(s);
      const escort = s.note && !s.rescue.safe && s.rescue.lead === null;
      const aim = escort ? stray : target;
      const move = timing || s.note || s.phase === "boarding";
      tick(s, move ? { x: aim.x - s.p.x, z: aim.z - s.p.z, dash: timing } : {});
      const guardian = s.enemies.find((e) => e.boss);
      if (guardian) boss ??= [s.lit, guardian.kind];
    }
    assert.equal(s.phase, "won");
    assert.equal(s.lit, bells);
    assert.equal(s.rescue.safe, true);
    assert.equal(s.swats, 0);
    assert.deepEqual(
      boss,
      line === "grove"
        ? [bells - 1, "monarch"]
        : line === "theatre"
          ? [bells - 1, "prima"]
          : line === "crown"
            ? [bells - 1, "eclipse"]
            : undefined,
    );
  });
}
