import test from "node:test";
import assert from "node:assert/strict";
import { depart, onward } from "../game/express.js";
import { bank, closeLeg } from "../game/overtime.js";
import { records } from "../client/pass.js";
const storage = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
};
function journey(n, crew = false, points = 2000) {
  let s = depart({ overtime: true });
  for (let i = 0; i < n; i++) {
    if (i) s = onward(s, "cruise");
    if (crew) s.you = 2;
    s.phase = "won";
    s.clock = 15;
    s.score = points;
    closeLeg(s, () => 0);
  }
  return s;
}
test("only banked points count; real rescued passengers survive even when a dare is lost; local records are untouched", () => {
  const db = storage();
  db.setItem("afterbell:best", "18");
  db.setItem("afterbell:score:mothline", "123");
  const b = records(db),
    s = journey(1);
  s.rescue.safe = true;
  b.save(s);
  assert.equal(b.read("mothline").best, 18);
  assert.equal(b.read("mothline").score, 123);
  assert.ok(b.invited("mothline"));
  assert.equal(b.overtime().best, 0);
  const loss = onward(s, "dare");
  loss.phase = "lost";
  b.save(loss);
  assert.equal(b.overtime().best, 0);
  assert.ok(!b.canPaint("brass"));
  bank(s);
  b.save(s);
  b.save(s);
  assert.equal(records(db).overtime().best, 2000);
  assert.equal(b.overtime(true).best, 0);
  assert.ok(b.canPaint("brass"));
  assert.equal(b.paint("brass"), "brass");
  assert.equal(records(db).paint(), "brass");
  assert.ok(!b.canPaint("bluehour"));
});
test("separate scorebooks retain best, longest and a real last slip; old express paints continue to work", () => {
  const db = storage();
  db.setItem(
    "afterbell:tour:firefly",
    JSON.stringify({ score: 3000, ms: 40000, stars: ["finish"] }),
  );
  db.setItem("afterbell:paint", '"firefly"');
  const b = records(db);
  assert.equal(b.paint(), "firefly");
  const a = journey(3, true, 5000);
  bank(a);
  b.save(a);
  assert.ok(b.canPaint("bluehour"));
  assert.ok(!b.canPaint("daybreak"));
  b.save(journey(6, true));
  const c = journey(1, true, 3200);
  bank(c);
  b.save(c);
  const result = records(db).overtime(true);
  assert.equal(result.best, 15000);
  assert.equal(result.longest, 6);
  assert.deepEqual(result.last, c.run.log);
  assert.equal(b.overtime().longest, 0);
  assert.equal(b.paint("daybreak"), "daybreak");
  assert.equal(b.paint("firefly"), "firefly");
});
test("malformed or inaccessible browser data grants no free colors and cannot block a bank", () => {
  const db = storage();
  db.setItem("afterbell:overtime", '{"best":7,"longest":6,"last":[]}');
  db.setItem("afterbell:paint", '"daybreak"');
  assert.equal(records(db).paint(), "");
  const b = records({
    getItem() {
      throw Error();
    },
    setItem() {
      throw Error();
    },
  });
  b.save(journey(6));
  assert.equal(b.overtime().longest, 6);
  assert.equal(b.paint("daybreak"), "daybreak");
  assert.equal(b.canPaint("constructor"), false);
});

test("route labels tell the truth about their bonuses, deadlines and risks; guests see live signals", async () => {
  const { plan, clockFace } = await import("../client/overtime.js");
  const s = journey(1, true);
  s.run.votes = { 2: "dare" };
  const o = plan(s);
  assert.match(o.dare.title, /Dare/);
  assert.ok(o.dare.detail.includes("1,000"));
  assert.ok(o.cruise.title.includes(s.run.offers[0].seconds + "s"));
  assert.ok(o.dare.voters.includes("2"));
  const p = onward(s, "dare");
  assert.equal(clockFace(p).line, 2);
  assert.equal(clockFace(p).points, s.run.total);
  assert.equal(clockFace(p).seconds, p.deadline);
  bank(s);
  assert.equal(plan(s), null);
  assert.equal(clockFace(depart({})), null);
});
test("an hourglass is visible only in active Overtime and one shared pickup removes both renderings", async () => {
  const { makeGlass } = await import("../client/hourglass.js");
  const { Group } = await import("three");
  const { sand } = await import("../game/overtime.js");
  const { tick } = await import("../game/shift.js");
  const { hourglass } = await import("../client/overtime.js");
  const scene = new Group(),
    draw = makeGlass(scene);
  const s = depart({ overtime: true });
  draw(s, true);
  assert.ok(scene.children[0].visible);
  assert.deepEqual(hourglass(s), sand.mothline);
  Object.assign(s.p, sand.mothline);
  tick(s);
  draw(s, true);
  assert.equal(hourglass(s), null);
  assert.ok(!scene.children[0].visible);
  assert.equal(hourglass(depart({})), null);
});
