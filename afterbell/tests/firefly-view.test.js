import test from "node:test";
import assert from "node:assert/strict";
import { depart } from "../game/express.js";
import { tick, tickCrew, seatView } from "../game/shift.js";
import { lines } from "../game/station.js";
const go = (p, where) => Object.assign(p, { x: where.x, z: where.z });
test("a lantern points to the other end with a live timer, confirms once and gets out of the way", async () => {
  const { lightView } = await import("../client/fireflies.js");
  assert.equal(lightView(depart({})), null);
  const s = depart({ line: "lilypond" }),
    [a, b] = lines.lilypond.lanterns;
  assert.equal(lightView(s).mode, "ready");
  go(s.p, a);
  tick(s);
  const v = lightView(s);
  assert.equal(v.mode, "racing");
  assert.match(v.labels[1], /4.0s/);
  go(s.p, { x: 0, z: 0 });
  for (let i = 0; i < 60; i++) tick(s);
  assert.match(lightView(s).labels[1], /3.0s/);
  go(s.p, b);
  tick(s);
  assert.equal(lightView(s).mode, "linked");
  assert.match(lightView(s).labels[0], /\+2/);
  s.clock += 4;
  assert.deepEqual(lightView(s).labels, []);
  s.phase = "boarding";
  assert.equal(lightView(s), null);
});
test("with four keepers every client sees the same pools and a booth change drops all visuals", async () => {
  const { fires } = await import("../client/fireflies.js");
  const s = depart({
    line: "grove",
    seats: [1, 2, 3, 4].map((slot) => ({ slot, role: "fern" })),
  });
  tickCrew(s, { 1: { skill: true }, 3: { skill: true } });
  for (const a of s.crew) assert.equal(fires(seatView(s, a.slot)).length, 2);
  s.phase = "boarding";
  assert.equal(fires(seatView(s, 2)).length, 0);
});

test("both scenes have flower tiles, botanical scenery, and visible mobile lanterns", async () => {
  const { gardenTiles, plantGarden, drawGardens } = await import(
    "../client/gardens.js"
  );
  for (const kind of ["lotus", "wisteria"]) {
    const fills = [],
      pieces = [];
    const g = new Proxy(
      {
        fill() {
          fills.push(this.fillStyle);
        },
      },
      { get: (o, k) => o[k] ?? (() => {}) },
    );
    gardenTiles(g, kind);
    assert.ok(fills.length > 15);
    const n = fills.length;
    drawGardens(g, kind);
    assert.ok(fills.length > n + 15);
    plantGarden((...d) => pieces.push(d), kind);
    assert.ok(pieces.length > 50);
    assert.ok(pieces.every((p) => p.slice(1, 9).every(Number.isFinite)));
  }
});
test("3D lamps change material without painting the other lamp; pooled field and lamps clear on next ride", async () => {
  const { Group } = await import("three");
  const { makeFestival } = await import("../client/lanterns.js");
  const root = new Group(),
    draw = makeFestival(root);
  const s = depart({ line: "lilypond", role: "fern" });
  draw(s, true);
  const a = root.getObjectByName("lamp0"),
    b = root.getObjectByName("lamp1");
  assert.equal(a.material, b.material);
  go(s.p, lines.lilypond.lanterns[0]);
  tick(s, { skill: true });
  draw(s, true);
  assert.notEqual(a.material, b.material);
  assert.ok(root.getObjectByName("pool0").visible);
  draw(depart({}), true);
  assert.ok(root.children.every((x) => !x.visible));
});

test("a new kitten does not offer to abandon an express at an intermediate stop", async () => {
  const { jobReceipt } = await import("../client/club.js");
  const { onward } = await import("../game/express.js");
  const els = {};
  const el = (id) => (els[id] ??= {});
  let s = depart({ tour: "firefly" });
  for (let i = 0; i < 3; i++) {
    s.phase = "won";
    s.rescue.safe = true;
    jobReceipt(el, s, "won", {}, () => {});
    assert.equal(el("club-next").hidden, i !== 2);
    if (i < 2) s = onward(s);
  }
});
