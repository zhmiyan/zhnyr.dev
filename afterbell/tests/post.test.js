import test from "node:test";
import assert from "node:assert/strict";
import {
  tick,
  tickCrew,
  newShift,
  newCrew,
  choose,
  seatView,
} from "../game/shift.js";
import { lines, gate, dist } from "../game/station.js";
import { hurt } from "../game/combat.js";
import { earned, challenges } from "../game/stamps.js";
import { depart, onward, tours } from "../game/express.js";
import { records } from "../client/pass.js";
const place = (p, at) => {
  p.x = at.x;
  p.z = at.z;
};
function first(s) {
  const a = s.crew?.[0] ?? s;
  place(a.p, lines[s.line].route[0]);
  a.note = true;
  s.crew ? tickCrew(s) : tick(s);
  assert.equal(s.phase, "choice");
}
test("Night Mail opens one optional letter at bell one; simultaneous notes and mail are independent", () => {
  const s = depart({ tour: "post" });
  assert.deepEqual(tours.post?.stops, ["mothline", "apricot", "cloudpost"]);
  assert.ok(!s.post);
  first(s);
  assert.ok(s.post);
  assert.equal(s.post.slot, null);
  const at = { ...s.post };
  place(s.p, at);
  tick(s);
  assert.equal(s.post.slot, null, "kit pauses pickup");
  choose(s, "ward");
  s.note = true;
  tick(s);
  assert.equal(s.post.slot, 0);
  assert.equal(s.note, true);
  const old = s.score;
  place(s.p, s.post.box);
  tick(s);
  assert.equal(s.post.sent, true);
  assert.equal(s.note, true);
  assert.equal(s.lit, 1);
  assert.equal(s.fares, 4);
  assert.equal(s.score - old, 350);
  assert.equal(s.chain, 1);
  for (let i = 0; i < 20; i++) tick(s);
  assert.equal(s.score - old, 350);
  assert.equal(s.events.filter((e) => e === "posted").length, 1);
});

test("one carrier wins a pickup, loses the envelope on damage and the partner can finish it", () => {
  const s = newCrew("cloudpost", [{ slot: 1 }, { slot: 3 }]);
  first(s);
  choose(s, "stride");
  const [a, b] = s.crew;
  for (const actor of s.crew) place(actor.p, s.post);
  tickCrew(s);
  assert.equal(s.post.slot, 1);
  assert.equal(seatView(s, 3).post.slot, 1);
  place(b.p, s.post.box);
  tickCrew(s);
  assert.equal(s.post.sent, false);
  a.p.guard = 0.5;
  hurt(s, a.p);
  assert.equal(s.post.slot, 1);
  a.p.guard = 0;
  hurt(s, a.p);
  assert.equal(s.post.slot, null);
  place(b.p, s.post);
  place(a.p, gate);
  tickCrew(s);
  assert.equal(s.post.slot, null);
  for (let i = 0; i < 55; i++) tickCrew(s);
  assert.equal(s.post.slot, 3);
  place(b.p, s.post.box);
  tickCrew(s);
  assert.equal(s.post.sent, true);
  assert.equal(s.fares, 4);
});
test("disconnect leaves mail where the keeper stood, not on an empty seat", () => {
  const s = newCrew("exchange", [{ slot: 1 }, { slot: 2 }]);
  first(s);
  choose(s, "stride");
  place(s.p, s.post);
  tickCrew(s);
  s.p.x += 0.7;
  tickCrew(s);
  const last = s.p.x;
  s.crew.shift();
  s.p = s.crew[0].p;
  tickCrew(s);
  assert.equal(s.post.slot, null);
  assert.equal(s.post.x, last);
});

test("the stamp is banked on arrival only, in the correct mode, and the next stop starts clean", () => {
  const map = new Map(),
    book = records({
      getItem: (k) => map.get(k),
      setItem: (k, v) => map.set(k, v),
    });
  const s = depart({ tour: "post" });
  first(s);
  choose(s, "ward");
  place(s.p, s.post);
  tick(s);
  place(s.p, s.post.box);
  tick(s);
  assert.ok(s.post.sent);
  s.phase = "lost";
  book.save(s);
  assert.deepEqual(book.read(s.line).stamps, []);
  s.phase = "won";
  assert.deepEqual(earned(s), ["board", "post"]);
  book.save(s);
  assert.deepEqual(book.read(s.line).stamps, ["board", "post"]);
  assert.deepEqual(book.read(s.line, true).stamps, []);
  assert.equal(book.read(s.line).score, 0);
  const b = onward(s);
  assert.equal(b.line, "apricot");
  assert.ok(!b.post);
  first(b);
  assert.equal(b.post.sent, false);
});
test("every stop offers one letter away from bells, clocks, the cat and the boarding door", async () => {
  const { letters } = await import("../game/post.js");
  assert.deepEqual(Object.keys(letters).sort(), Object.keys(lines).sort());
  for (const line of Object.values(lines)) {
    const letter = letters[line.id];
    assert.ok(challenges(line).post);
    assert.ok(dist(letter, letter.box) > 4);
    for (const p of [letter, letter.box])
      for (const other of [...line.route, ...line.sources, line.stray, gate])
        assert.ok(dist(p, other) > 2.15, `${line.id}: ${JSON.stringify(p)}`);
  }
});

test("release validation catches unreachable mailboxes and a blank letter title", async () => {
  const { letters } = await import("../game/post.js"),
    { validate } = await import("../scripts/validate.mjs");
  for (const m of [
    { ...letters.pier, box: gate },
    { ...letters.pier, x: 999 },
    { ...letters.pier, title: "" },
  ])
    assert.throws(
      () => validate({ post: { ...letters, pier: m } }),
      /pier.*mail/,
    );
});
