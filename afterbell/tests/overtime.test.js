import { test } from "node:test";
import assert from "node:assert/strict";
import { depart, onward, destination } from "../game/express.js";
import { choose, tick, tickCrew, seatView } from "../game/shift.js";
import { lines, gate } from "../game/station.js";
import { leaveShop } from "../game/fares.js";
import { earned } from "../game/stamps.js";
const place = (p, { x, z }) => Object.assign(p, { x, z });
function frame(s) {
  if (s.crew) tickCrew(s);
  else tick(s);
}
function ride(s) {
  const actor = s.crew?.[0] ?? s;
  for (const bell of lines[s.line].route) {
    if (s.phase === "choice")
      assert.ok(
        choose(
          s,
          ["stride", "sweep", "tempo", "nine", "ward", "boots"][
            s.run.log.length
          ],
        ),
      );
    if (s.phase === "shop") leaveShop(s);
    actor.note = true;
    place(actor.p, bell);
    frame(s);
  }
  assert.equal(s.phase, "boarding");
  for (const a of s.crew ?? [s]) place(a.p, gate);
  for (let i = 0; i < 66; i++) frame(s);
  assert.equal(s.phase, "won");
}
test("Overtime starts with a timed Mothline shift; standard services keep their clocks and routes", () => {
  const s = depart({
    overtime: true,
    role: "wren",
    line: "grove",
    rule: "static",
  });
  assert.equal(s.line, "mothline");
  assert.equal(s.p.role, "wren");
  assert.equal(s.rule, "standard");
  assert.equal(s.run.total, 0);
  assert.equal(s.deadline, 23);
  assert.equal(destination(s), null);
  assert.equal(onward(s, "cruise"), null);
  assert.ok(!depart({ overtime: "true" }).run);
  assert.equal(depart({}).deadline, 0);
  assert.ok(!depart({ tour: "post", overtime: true }).run);
  assert.ok(!depart({ overtime: true, job: "mothline" }).run);
});
test("the hourglass pays once to the crew, keeps the chain and does not advance a bell; kit pauses the whole clock", async () => {
  const { sand } = await import("../game/overtime.js");
  const s = depart({ overtime: true, seats: [{ slot: 1 }, { slot: 4 }] });
  for (const a of s.crew) place(a.p, sand.mothline);
  const until = s.deadline;
  frame(s);
  frame(s);
  assert.ok(seatView(s, 4).run.sand);
  assert.equal(s.deadline, until + 5);
  assert.equal(s.score, 250);
  assert.equal(s.chain, 0);
  assert.equal(s.lit, 0);
  const a = s.crew[0];
  place(a.p, lines.mothline.route[0]);
  a.note = true;
  frame(s);
  assert.equal(s.deadline, until + 8);
  assert.equal(s.phase, "choice");
  const before = s.clock;
  for (let i = 0; i < 65; i++) frame(s);
  assert.equal(s.clock, before);
});

test("two offers after boarding, no skipping, no replaying bonuses, no rerolls, no repeated lines across a six-stop run", async () => {
  const { bank } = await import("../game/overtime.js");
  let s = depart({ overtime: true, role: "fern" }),
    total = 0;
  const cards = new Set([s.line]);
  for (let i = 1; i <= 6; i++) {
    assert.equal(s.run.log.length, i - 1);
    assert.equal(s.run.sand, false);
    assert.equal(s.gear.length, i - 1);
    assert.equal(s.p.hp, s.p.stats.maxHp);
    assert.ok(!bank(s));
    ride(s);
    const r = s.run;
    total += s.score + r.card.bonus;
    assert.equal(r.total, total);
    assert.equal(r.log.length, i);
    assert.equal(r.log.at(-1).line, s.line);
    assert.equal(r.banked, i === 6);
    assert.deepEqual(earned(s), ["board"]);
    assert.equal(onward(s), null);
    assert.equal(onward(s, "constructor"), null);
    if (i === 6) {
      assert.deepEqual(r.offers, []);
      assert.equal(onward(s, "cruise"), null);
      assert.ok(!bank(s));
      break;
    }
    const [cruise, dare] = r.offers;
    assert.equal(cruise.rule, "standard");
    assert.notEqual(dare.rule, "standard");
    assert.equal(dare.bonus, 1000);
    assert.ok(cruise.seconds > 0 && dare.seconds > 0);
    const before = JSON.stringify(r.offers);
    for (let t = 0; t < 10; t++) tick(s);
    assert.equal(JSON.stringify(r.offers), before);
    for (const card of r.offers) {
      assert.ok(!cards.has(card.line));
      cards.add(card.line);
    }
    const chosen = i % 2 ? dare : cruise;
    const next = onward(s, chosen.key);
    assert.equal(next.rule, chosen.rule);
    assert.equal(next.line, chosen.line);
    assert.equal(next.deadline, chosen.seconds);
    assert.equal(next.p.role, "fern");
    assert.equal(next.fares, 4);
    assert.equal(next.run.total, total);
    s = next;
  }
  assert.equal(cards.size, 11);
});
test("bank is final, while losing by the clock on a dare never banks previous stops", async () => {
  const { bank } = await import("../game/overtime.js");
  const s = depart({ overtime: true });
  ride(s);
  const risk = onward(s, "dare");
  risk.clock = risk.deadline - 1 / 60;
  frame(risk);
  assert.equal(risk.phase, "lost");
  assert.equal(risk.expired, true);
  assert.ok(!bank(risk));
  assert.ok(!risk.run.banked);
  assert.equal(onward(risk, "cruise"), null);
  assert.ok(bank(s));
  assert.equal(s.run.total, s.score);
  assert.equal(onward(s, "dare"), null);
  assert.ok(!bank(s));
  assert.ok(!bank(depart({})));
  assert.equal(s.run.offers.length, 0);
});

test("only current seats can signal a listed option; a vote cannot direct the tram", async () => {
  const { signal, bank } = await import("../game/overtime.js");
  const s = depart({
    overtime: true,
    seats: [
      { slot: 1, role: "pip" },
      { slot: 3, role: "fern" },
    ],
  });
  assert.ok(!signal(s, 3, "bank", 0));
  ride(s);
  for (const [slot, vote, stop] of [
    [3, "bank", 0],
    [3, "free", 1],
    [3, {}, 1],
    [4, "dare", 1],
  ])
    assert.ok(!signal(s, slot, vote, stop));
  assert.ok(signal(s, 3, "bank", 1));
  assert.ok(!s.run.banked);
  assert.ok(!signal(s, 3, "bank", 1));
  assert.ok(signal(s, 3, "dare", 1));
  assert.deepEqual(seatView(s, 1).run.votes, { 3: "dare" });
  const next = onward(s, "cruise");
  assert.deepEqual(next.run.votes, {});
  assert.equal(next.crew[1].p.role, "fern");
  assert.equal(next.rule, "standard");
  assert.ok(bank(s));
  assert.deepEqual(s.run.votes, {});
});
test("every eligible stop has a reachable hourglass away from the bell and the crew spawn; a bad festival table blocks packing", async () => {
  const { sand } = await import("../game/overtime.js"),
    { validate } = await import("../scripts/validate.mjs");
  assert.deepEqual(Object.keys(sand).sort(), Object.keys(lines).sort());
  for (const bad of [
    gate,
    lines.pier.stray,
    { x: 0, z: 3.3 },
    { x: NaN, z: 3 },
    { x: 914, z: 0 },
  ])
    assert.throws(
      () => validate({ clocks: { ...sand, pier: bad } }),
      /pier.*hourglass/,
    );
  assert.throws(
    () => validate({ clocks: { mothline: sand.mothline } }),
    /Overtime/,
  );
});
test("no last-tick time rescue and no hourglass interaction during boarding", async () => {
  const { sand } = await import("../game/overtime.js");
  for (const phase of ["boarding", "play"]) {
    const s = depart({ overtime: true });
    s.phase = phase;
    place(s.p, sand.mothline);
    if (phase === "play") s.clock = s.deadline - 1 / 60;
    tick(s);
    assert.equal(s.run.sand, false);
    assert.equal(s.score, 0);
    assert.equal(s.phase, phase === "play" ? "lost" : "boarding");
  }
});
