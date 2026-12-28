import { test } from "node:test";
import assert from "node:assert/strict";
import { depart, onward, tally } from "../game/express.js";
import { records } from "../client/pass.js";
function store() {
  const m = new Map();
  return { getItem: (k) => m.get(k), setItem: (k, v) => m.set(k, v) };
}
function arrive(s, n) {
  s.phase = "won";
  s.score = n * 700;
  s.clock = 10 + n / 10;
  s.rescue.safe = n !== 2;
  return s;
}
test("three separate splits sum to the ticket, double notifications are harmless and only a finish saves a recap", () => {
  const db = store(),
    b = records(db);
  let s = depart({ tour: "milk" });
  for (let i = 1; i <= 3; i++) {
    arrive(s, i);
    b.save(s);
    b.save(s);
    assert.equal(b.splits(s).length, i);
    if (i < 3) {
      assert.deepEqual(b.lastTrip("milk"), []);
      s = onward(s);
    }
  }
  const rows = records(db).lastTrip("milk");
  assert.deepEqual(
    rows.map((r) => r.score),
    [700, 1400, 2100],
  );
  assert.deepEqual(
    rows.map((r) => r.ms),
    [10100, 10200, 10300],
  );
  assert.deepEqual(
    rows.map((r) => r.cat),
    [true, false, true],
  );
  assert.equal(
    rows.reduce((a, r) => a + r.ms, 0),
    tally(s).ms,
  );
  assert.equal(
    rows.reduce((a, r) => a + r.score, 0),
    tally(s).score,
  );
  assert.deepEqual(b.lastTrip("milk", true), []);
  assert.equal(b.read("apricot").score, 0);
});

test("a slower crew ride neither erases old records nor fabricates missing splits", () => {
  const db = store();
  db.setItem(
    "afterbell:crew:tour:milk",
    JSON.stringify({ ms: 30000, score: 4800, stars: ["finish", "family"] }),
  );
  db.setItem("afterbell:crew:last:milk", "[{}]");
  const b = records(db);
  assert.deepEqual(b.lastTrip("milk", true), []);
  let s = depart({ tour: "milk" });
  for (let n = 1; n <= 3; n++) {
    s.you = 2;
    arrive(s, n);
    b.save(s);
    if (n !== 3) s = onward(s);
  }
  assert.equal(b.lastTrip("milk", true).length, 3);
  assert.deepEqual(b.lastTrip("milk"), []);
  assert.deepEqual(b.ticket("milk", true), {
    ms: 30000,
    score: 4800,
    stars: ["finish", "family", "speed"],
  });
  const retry = depart({ tour: "milk" });
  retry.phase = "lost";
  retry.you = 2;
  b.save(retry);
  assert.deepEqual(b.splits(retry), []);
  assert.equal(records(db).lastTrip("milk", true).length, 3);
});
test("delta compares time and points independently, first clear is not a made-up improvement", async () => {
  const { comparison } = await import("../client/recap.js");
  const t = { score: 4200, ms: 30600 };
  assert.equal(comparison(t, { ms: 0, score: 0 }), "First clear");
  assert.equal(comparison(t, { ms: 31200, score: 4200 }), "0.6s faster");
  assert.equal(comparison(t, { ms: 30000, score: 3800 }), "+400 pts");
  assert.equal(
    comparison(t, { ms: 30601, score: 3800 }),
    "+400 pts · 0.001s faster",
  );
});
