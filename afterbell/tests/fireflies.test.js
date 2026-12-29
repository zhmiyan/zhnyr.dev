import test from "node:test";
import assert from "node:assert/strict";
import { depart, onward, tally, tours } from "../game/express.js";
import { tick, tickCrew, seatView, choose } from "../game/shift.js";
import { lines, gate } from "../game/station.js";
import { earned, challenges } from "../game/stamps.js";
import { leaveShop } from "../game/fares.js";
import { validate } from "../scripts/validate.mjs";
const move = (p, pt) => Object.assign(p, { x: pt.x, z: pt.z });
const idle = (s, n) => {
  for (let i = 0; i < n; i++) tick(s);
};
test("Firefly Express follows the festival, no other express or boss ticket gets bonus lamps", () => {
  const s = depart({ tour: "firefly" });
  assert.equal(s.line, "pier");
  assert.ok(s.lamps);
  assert.equal(tours.firefly.paint, "Honeydew");
  for (const l of ["pier", "lilypond", "grove"])
    assert.ok(depart({ line: l }).lamps);
  for (const tour of ["curtain", "milk"]) assert.ok(!depart({ tour }).lamps);
  assert.equal(depart({ line: "mothline" }).lamps, undefined);
});
test("the flame stays while occupied, fades four seconds after leaving and can be retried in reverse", () => {
  const s = depart({ line: "lilypond" });
  s.spawn = 1000;
  const [left, right] = lines.lilypond.lanterns;
  move(s.p, left);
  idle(s, 310);
  assert.equal(s.lamps.first, 0);
  assert.ok(s.lamps.until - s.clock > 3.99);
  move(s.p, { x: 0, z: 0 });
  idle(s, 120);
  s.phase = "choice";
  const then = s.clock;
  idle(s, 330);
  assert.equal(s.clock, then);
  choose(s, "ward");
  idle(s, 122);
  assert.equal(s.lamps.first, null);
  move(s.p, right);
  tick(s);
  assert.equal(s.lamps.first, 1);
  assert.equal(s.score, 0);
  move(s.p, left);
  s.note = true;
  tick(s);
  assert.ok(s.lamps.lit);
  assert.equal(s.note, true);
  assert.equal(s.score, 400);
  assert.equal(s.fares, 2);
  assert.equal(s.lit, 0);
  assert.equal(s.chain, 0);
  assert.ok(s.p.guard >= 3);
  for (let i = 0; i < 5; i++) {
    move(s.p, i % 2 ? left : right);
    tick(s);
  }
  assert.equal(s.score, 400);
  assert.equal(s.fares, 2);
  assert.deepEqual(earned(s), []);
});

test("two seats, one shared bonus; a downed seat never lights a lamp and host departure cannot steal a link", () => {
  const shift = () =>
    depart({ line: "grove", seats: [{ slot: 1 }, { slot: 3 }, { slot: 4 }] });
  const [a, b] = lines.grove.lanterns;
  const s = shift();
  const [host, other, last] = s.crew;
  move(host.p, b);
  move(other.p, a);
  move(last.p, a);
  tickCrew(s);
  assert.equal(s.events.filter((e) => e === "bloom").length, 1);
  assert.ok(s.crew.every((v) => v.p.guard >= 3));
  assert.equal(s.score, 400);
  assert.equal(s.fares, 2);
  const u = shift();
  move(u.crew[0].p, b);
  move(u.crew[1].p, a);
  u.crew[1].p.hp = 0;
  tickCrew(u);
  assert.equal(u.score, 0);
  u.crew.shift();
  u.p = u.crew[0].p;
  move(u.crew[1].p, a);
  tickCrew(u);
  assert.equal(seatView(u, 4).lamps.lit, true);
  assert.equal(u.fares, 2);
});
test("three fresh pairs, optional boarding, stamps only on a completed ride and a full festival tally", () => {
  let s = depart({ tour: "firefly" });
  for (const [i, id] of ["pier", "lilypond", "grove"].entries()) {
    assert.equal(s.line, id);
    assert.equal(s.lamps.first, null);
    assert.equal(s.lamps.lit, false);
    for (const l of lines[id].lanterns) {
      move(s.p, l);
      tick(s);
    }
    assert.equal(s.lamps.lit, true);
    assert.deepEqual(earned(s), []);
    for (const bell of lines[id].route) {
      if (s.phase === "choice") choose(s, ["ward", "stride", "sweep"][i]);
      if (s.phase === "shop") leaveShop(s);
      s.note = true;
      move(s.p, bell);
      tick(s);
    }
    move(s.p, gate);
    idle(s, 65);
    assert.equal(s.phase, "won");
    assert.ok(earned(s).includes("light"));
    assert.equal(tally(s).links, i + 1);
    if (i < 2) s = onward(s);
  }
  assert.ok(tally(s).stars.includes("finish"));
  assert.equal(onward(s), null);
  const late = depart({ line: "grove" });
  late.phase = "boarding";
  for (const l of lines.grove.lanterns) {
    move(late.p, l);
    tick(late);
  }
  move(late.p, gate);
  idle(late, 65);
  assert.equal(late.phase, "won");
  assert.ok(!earned(late).includes("light"));
});
test("the packer rejects overlapping, missing or unreachable lights and unplayable festival tickets", () => {
  const l = lines.lilypond;
  for (const lanterns of [
    [l.stray],
    l.sources,
    [l.lanterns[0], gate],
    [{ x: 50, z: 1 }, l.lanterns[1]],
    [l.lanterns[0], l.lanterns[0]],
  ])
    assert.throws(
      () => validate({ lines: { ...lines, lilypond: { ...l, lanterns } } }),
      /lilypond.*lantern/,
    );
  assert.throws(
    () =>
      validate({
        tours: {
          ...tours,
          firefly: {
            ...tours.firefly,
            stops: ["mothline", "grove", "lilypond"],
          },
        },
      }),
    /firefly.*lantern/,
  );
});
