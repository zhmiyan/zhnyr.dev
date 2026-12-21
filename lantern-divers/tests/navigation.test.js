import test from "node:test";
import assert from "node:assert/strict";
import {
  district as d,
  dist,
  lineOpen,
  RADIUS,
  clear,
} from "../shared/world.js";
import * as nav from "../shared/navigation.js";

function state(q, pos, carrier = null) {
  return {
    phase: "dive",
    you: 0,
    crew: [{ slot: 0, pos, air: 100 }],
    beam: 3,
    quest: q.id,
    carrier,
  };
}
for (const q of d.requests.slice(1)) {
  for (const [route, from, carrier, goal] of [
    ["from directly above the roof", [q.at[0], -3, q.at[2]], null, q.at],
    [
      "carrying the relic against the ceiling",
      [q.at[0], q.at[1] + 1.6, q.at[2]],
      0,
      d.dock,
    ],
    ["outbound", d.dock, null, q.at],
    ["home", q.at, 0, d.dock],
  ])
    test(`${q.form} ${route} has a swimmable bearing all the way`, () => {
      let pos = from;
      for (let i = 0; i < 8 && dist(pos, goal) > 0.1; i++) {
        const t = nav.bearingTarget(d, state(q, pos, carrier));
        assert.ok(dist(t.at, pos) > 0.1, "no stuck bearing");
        assert.ok(
          lineOpen(d, pos, t.at, RADIUS - 0.001),
          JSON.stringify({ pos, t }),
        );
        for (let step = 1; step <= 50; step++)
          assert.ok(
            clear(
              d,
              pos.map((v, j) => v + ((t.at[j] - v) * step) / 50),
            ),
            JSON.stringify({ pos, t, step }),
          );
        pos = t.at;
      }
      assert.deepEqual(pos, goal);
    });
}
test("lost crew lens sends the stranded swimmer to the workshop, not an invisible item", () => {
  const q = d.requests[1],
    s = { ...state(q, d.dock), beam: 1, profile: { lens: 1, pearls: 3 } };
  assert.deepEqual(nav.bearingTarget(d, s).at, d.dock);
  assert.ok(nav.needsWorkshop(d, s));
  s.carrier = 0;
  assert.ok(!nav.needsWorkshop(d, s));
});
test("camera cannot cross a wall or skim through the dock", () => {
  const boxes = [...d.solids, ...nav.deck];
  for (const [pos, desired] of [
    [d.dock, [0, 0.54, 9.8]],
    [
      [0, -11, -10],
      [0, -10, -14],
    ],
    [
      [8, -14.69, -17],
      [8, -12, -19],
    ],
  ]) {
    const tip = nav.cameraTip(boxes, pos, desired);
    assert.ok(clear({ solids: boxes }, tip, 0.13));
    assert.ok(lineOpen({ solids: boxes }, pos, tip, 0.13));
    assert.notDeepEqual(tip, desired);
  }
});

test("a close inspection lifts the model beside the suit, never moves the server pickup or moves it through wood", () => {
  assert.equal(typeof nav.inspectAt, "function");
  for (const q of d.requests) {
    const locked = [...q.at];
    for (const yaw of [0, Math.PI / 2, Math.PI]) {
      const at = nav.inspectAt(d, q.at, q.at, [
        Math.cos(yaw),
        0,
        -Math.sin(yaw),
      ]);
      assert.ok(dist(q.at, at) > 0.9);
      assert.ok(clear(d, at));
      assert.deepEqual(q.at, locked);
    }
    assert.deepEqual(nav.inspectAt(d, d.dock, q.at, [1, 0, 0]), locked);
  }
});
