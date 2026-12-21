import test from "node:test";
import assert from "node:assert/strict";
import { depart, onward } from "../game/express.js";
import { records } from "../client/pass.js";
const mem = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
};
function ride(
  book,
  { speed = true, rescue = true, score = 400, crew = false } = {},
) {
  let s = depart({ tour: "milk" });
  while (s) {
    s.you = crew ? 1 : undefined;
    s.phase = "won";
    s.score = score;
    s.clock = speed ? 17 : 40;
    s.rescue.safe = rescue;
    book.save(s);
    s = onward(s);
  }
}
test("boarding an express stop keeps the kitten but not a gear-assisted station record", () => {
  const db = mem();
  db.setItem("afterbell:best", "19");
  db.setItem("afterbell:score:mothline", "301");
  const book = records(db),
    a = depart({ tour: "milk" });
  a.phase = "won";
  a.clock = 8;
  a.score = 4500;
  a.rescue.safe = true;
  book.save(a);
  const reload = records(db);
  assert.deepEqual(reload.read("mothline"), {
    best: 19,
    score: 301,
    stamps: ["board", "rescue"],
  });
  assert.deepEqual(reload.ticket("milk"), { score: 0, ms: 0, stars: [] });
  assert.equal(reload.paint(), "");
  assert.equal(reload.paint("milk"), "");
});
test("completed tickets bank the best total, fastest trip, and union of stars without crossing modes", () => {
  const db = mem(),
    book = records(db);
  ride(book, { crew: true, speed: false });
  const other = records(db);
  assert.equal(other.ticket("milk").score, 0);
  assert.deepEqual(other.ticket("milk", true), {
    score: 1200,
    ms: 120000,
    stars: ["finish", "family"],
  });
  ride(other, { score: 150, crew: true, rescue: false });
  assert.deepEqual(other.ticket("milk", true), {
    score: 1200,
    ms: 51000,
    stars: ["finish", "family", "speed"],
  });
  assert.equal(other.paint("milk"), "milk");
  assert.equal(records(db).paint(), "milk");
  other.paint("");
  assert.equal(records(db).paint(), "");
  db.setItem("afterbell:crew:tour:milk", "{");
  assert.equal(records(db).paint("milk"), "");
});
test("tickets work in memory if the browser rejects storage", () => {
  const book = records({
    getItem() {
      throw Error("no");
    },
    setItem() {
      throw Error("no");
    },
  });
  ride(book);
  assert.equal(book.ticket("milk").score, 1200);
  assert.equal(book.paint("milk"), "milk");
  assert.equal(book.paint(), "milk");
});
