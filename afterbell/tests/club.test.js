import test from "node:test";
import assert from "node:assert/strict";
import { depart, onward } from "../game/express.js";
import { tick, tickCrew, seatView, choose } from "../game/shift.js";
import { gate, lines } from "../game/station.js";
import { leaveShop } from "../game/fares.js";
const pos = (p, { x, z }) => Object.assign(p, { x, z });
test("a named job owns its route and first footprint, never the client or a through ticket", () => {
  const s = depart({ job: "mothline", line: "pier" });
  assert.equal(s.line, "apricot");
  assert.deepEqual(s.job, { id: "mothline", marks: [] });
  assert.equal(depart({ job: "constructor" }).job, undefined);
  assert.equal(depart({ tour: "post", job: "mothline" }).job, undefined);
  pos(s.p, { x: 6, z: 0 });
  tick(s);
  assert.deepEqual(s.job.marks, [0]);
  assert.equal(s.score, 0);
  assert.equal(s.fares, 0);
  assert.equal(s.lit, 0);
});

test("Biscuit needs an actual swing and note at the right places; never consume a note or count a pause", () => {
  const s = depart({ job: "mothline" });
  s.spawn = 1000;
  pos(s.p, { x: -6, z: 0 });
  tick(s, { swing: true });
  assert.equal(s.job.marks.length, 0);
  for (let i = 0; i < 32; i++) tick(s);
  pos(s.p, { x: 6, z: 0 });
  tick(s);
  pos(s.p, { x: -6, z: 0 });
  tick(s);
  assert.equal(s.job.marks.length, 1);
  s.phase = "choice";
  tick(s, { swing: true });
  assert.equal(s.job.marks.length, 1);
  choose(s, "ward");
  tick(s, { swing: true });
  assert.equal(s.job.marks.length, 2);
  pos(s.p, { x: -3, z: -3 });
  tick(s);
  assert.equal(s.job.marks.length, 2);
  s.note = true;
  tick(s);
  assert.equal(s.note, true);
  assert.equal(s.job.marks.length, 3);
  tick(s);
  assert.equal(s.job.marks.length, 3);
});
test("a crew can share the trail, with one credit even if two dashes cross it, and no help from a downed seat", () => {
  const s = depart({ job: "exchange", seats: [{ slot: 1 }, { slot: 3 }] });
  assert.equal(s.line, "mothline");
  const [a, b] = s.crew;
  pos(a.p, { x: 6.5, z: 3.5 });
  tickCrew(s);
  assert.deepEqual(s.job.marks, [1]);
  for (const v of s.crew) pos(v.p, { x: -3, z: 0.5 });
  tickCrew(s);
  assert.deepEqual(s.job.marks, [1]);
  tickCrew(s, { 1: { dash: true }, 3: { dash: true } });
  assert.equal(s.job.marks.length, 2);
  a.p.hp = 0;
  pos(a.p, { x: 2.5, z: -1 });
  tickCrew(s);
  assert.equal(s.job.marks.length, 2);
  s.crew.shift();
  s.p = b.p;
  b.p.dash = 0;
  pos(b.p, { x: 2.5, z: -1 });
  tickCrew(s, { 3: { swing: true } });
  assert.deepEqual(seatView(s, 3).job.marks, [1, 1, 3]);
});

test("all twelve guides have a distinct away stop and the clues resolve in the shared simulation", async () => {
  const { jobs, currentClue } = await import("../game/club.js");
  assert.deepEqual(Object.keys(jobs).sort(), Object.keys(lines).sort());
  assert.equal(new Set(Object.values(jobs).map((j) => j.line)).size, 12);
  for (const [id, job] of Object.entries(jobs)) {
    const s = depart({ job: id });
    assert.notEqual(s.line, id);
    assert.equal(s.line, job.line);
    s.spawn = 1e3;
    for (const c of job.clues) {
      pos(s.p, c);
      s.p.dash = 0;
      s.note = c.action === "note";
      tick(s, { dash: c.action === "dash", swing: c.action === "swing" });
    }
    assert.equal(currentClue(s), null, id);
    assert.equal(s.score, 0);
    assert.equal(s.job.marks.length, 3);
    const retry = depart({ job: id });
    assert.deepEqual(retry.job.marks, []);
  }
});
test("an incomplete job never blocks regular boarding or leaks into the next local station", () => {
  const s = depart({ job: "mothline" });
  for (const bell of lines[s.line].route) {
    if (s.phase === "choice") choose(s, "ward");
    if (s.phase === "shop") leaveShop(s);
    pos(s.p, bell);
    s.note = true;
    tick(s);
  }
  assert.equal(s.phase, "boarding");
  pos(s.p, gate);
  for (let i = 0; i < 65; i++) tick(s);
  assert.equal(s.phase, "won");
  assert.deepEqual(s.job.marks, []);
  assert.ok(!onward(s).job);
});

test("the build rejects impossible actions, a home destination, overlapping clues and unreachable coordinates", async () => {
  const { jobs } = await import("../game/club.js"),
    { validate } = await import("../scripts/validate.mjs");
  const j = jobs.mothline;
  for (const first of [
    { x: 0, z: 0, action: "steal" },
    { x: 19, z: 0, action: "dash" },
    j.clues[1],
  ])
    assert.throws(
      () =>
        validate({
          jobs: { mothline: { ...j, clues: [first, ...j.clues.slice(1)] } },
        }),
      /mothline/,
    );
  assert.throws(
    () => validate({ jobs: { mothline: { ...j, line: "mothline" } } }),
    /mothline/,
  );
});
