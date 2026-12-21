import test from "node:test";
import assert from "node:assert/strict";
import {
  newShift,
  tick,
  choose,
  newCrew,
  tickCrew,
  seatView,
} from "../game/shift.js";
import { stationFor } from "../game/station.js";
import { hurt } from "../game/combat.js";
const at = (p, { x, z }) => Object.assign(p, { x, z });
test("Biscuit follows a note, pays once at the next bell and never spends the note", () => {
  const s = newShift(),
    l = stationFor(s.line);
  assert.equal(l.stray?.name, "Biscuit");
  at(s.p, l.stray);
  tick(s);
  assert.equal(s.rescue.lead, null);
  s.note = true;
  tick(s);
  assert.equal(s.rescue.lead, 0);
  assert.ok(s.note);
  assert.equal(s.score, 0);
  at(s.p, l.route[0]);
  tick(s);
  assert.equal(s.phase, "choice");
  assert.equal(s.rescue.safe, true);
  assert.equal(s.fares, 4);
  assert.equal(s.score, 550);
  assert.equal(s.chain, 1);
  choose(s, "stride");
  s.note = true;
  at(s.p, l.route[1]);
  tick(s);
  assert.equal(s.fares, 6);
  assert.equal(s.score, 800);
  assert.equal(s.events.filter((e) => e === "rescue").length, 1);
  assert.equal(newShift().rescue.safe, false);
});

test("an unguarded hit sends the cat back, but only before a rescue", () => {
  const s = newShift(),
    l = stationFor(s.line);
  s.note = true;
  at(s.p, l.stray);
  tick(s);
  s.p.guard = 0.1;
  hurt(s, s.p);
  assert.equal(s.rescue.lead, 0);
  s.p.guard = 0;
  hurt(s, s.p);
  tick(s);
  assert.equal(s.rescue.lead, null);
  assert.ok(s.note);
  for (let i = 0; i < 80; i++) tick(s);
  assert.equal(s.rescue.lead, 0);
  at(s.p, l.route[0]);
  tick(s);
  s.p.guard = 0;
  hurt(s, s.p);
  assert.ok(s.rescue.safe);
});
test("only the escort can lose the cat; a partner can ring the bell and both get the same reward", () => {
  const s = newCrew("mothline", [{ slot: 2 }, { slot: 4 }], "cargo"),
    [a, b] = s.crew,
    l = stationFor(s.line);
  for (const t of [a, b]) {
    at(t.p, l.stray);
    t.note = true;
  }
  tickCrew(s);
  assert.equal(seatView(s, 4).rescue.lead, 2);
  hurt(s, b.p);
  assert.equal(s.rescue.lead, 2);
  at(b.p, l.route[0]);
  tickCrew(s);
  for (const slot of [2, 4]) {
    const v = seatView(s, slot);
    assert.equal(v.rescue.points, 360);
    assert.equal(v.fares, 4);
    assert.equal(v.score, 660);
  }
});

test("if the escort leaves the shift, another seat can lead the cat", () => {
  const s = newCrew("mothline", [{ slot: 1 }, { slot: 2 }]),
    l = stationFor(s.line);
  const [a, b] = s.crew;
  at(a.p, l.stray);
  a.note = true;
  tickCrew(s);
  assert.equal(s.rescue.lead, 1);
  s.crew.shift();
  s.p = b.p;
  tickCrew(s);
  assert.equal(s.rescue.lead, null);
  b.note = true;
  at(b.p, l.stray);
  for (let i = 0; i < 70; i++) tickCrew(s);
  assert.equal(s.rescue.lead, 2);
});
test("the cat stamp needs both a rescue and a win and lives in the right pass", async () => {
  const { records } = await import("../client/pass.js");
  const db = new Map([["afterbell:best", "15.5"]]);
  const fresh = () =>
    records({ getItem: (k) => db.get(k), setItem: (k, v) => db.set(k, v) });
  const s = newShift();
  s.clock = 21;
  s.phase = "won";
  s.you = 1;
  fresh().save(s);
  assert.ok(!fresh().read(s.line, true).stamps.includes("rescue"));
  s.rescue.safe = true;
  s.phase = "lost";
  fresh().save(s);
  assert.ok(!fresh().read(s.line, true).stamps.includes("rescue"));
  s.phase = "won";
  fresh().save(s);
  assert.ok(fresh().read(s.line, true).stamps.includes("rescue"));
  assert.equal(fresh().read(s.line).best, 15.5);
  assert.ok(!fresh().read(s.line).stamps.includes("rescue"));
});

test("each stop has its own well-spaced passenger; invalid placements fail before release", async () => {
  const { lines, dist } = await import("../game/station.js"),
    { validate } = await import("../scripts/validate.mjs");
  const ids = Object.values(lines);
  assert.equal(new Set(ids.map((l) => l.stray.name)).size, ids.length);
  for (const l of ids) {
    for (const spot of [...l.route, ...l.sources])
      assert.ok(dist(l.stray, spot) > 2.3, l.id);
  }
  const l = lines.mothline;
  for (const patch of [{ x: 100 }, l.route[0], { coat: -2 }, { story: "" }]) {
    assert.throws(() =>
      validate({
        lines: { mothline: { ...l, stray: { ...l.stray, ...patch } } },
      }),
    );
  }
});
