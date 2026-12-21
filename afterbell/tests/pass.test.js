import test from "node:test";
import assert from "node:assert/strict";
import { newShift } from "../game/shift.js";
import { hurt } from "../game/combat.js";
import { lines } from "../game/station.js";

test("stamps require boarding, track real hits, and cannot be farmed by healing", async () => {
  const s = newShift();
  assert.equal(typeof lines.mothline.par, "number");
  const { earned } = await import("../game/stamps.js");
  assert.deepEqual(earned(s), []);
  s.phase = "won";
  assert.deepEqual(earned(s), ["board", "express", "clean"]);
  hurt(s, s.p);
  s.p.hp = s.p.stats.maxHp;
  s.clock = lines.mothline.par + 1;
  assert.deepEqual(earned(s), ["board"]);
  s.line = "pier";
  s.clock = 200;
  assert.deepEqual(earned(s), ["board"]);
  s.guardianDefeated = true;
  assert.deepEqual(earned(s), ["board", "guardian"]);
});
test("the browser pass keeps the old Yard time, merges stamps and separates crew records", async () => {
  const files = new Map([
    ["afterbell:best", "13.5"],
    ["afterbell:pass:exchange", "invalid"],
  ]);
  const storage = {
    getItem: (k) => files.get(k),
    setItem: (k, v) => files.set(k, v),
  };
  const { records } = await import("../client/pass.js");
  const book = records(storage);
  assert.deepEqual(book.read("mothline"), {
    best: 13.5,
    stamps: ["board", "express"],
  });
  const s = newShift();
  s.clock = 21;
  s.phase = "won";
  book.save(s);
  assert.deepEqual(records(storage).read(s.line), {
    best: 13.5,
    stamps: ["board", "express", "clean"],
  });
  assert.equal(book.read("exchange").best, 0);
  s.clock = 10;
  s.you = 2;
  book.save(s);
  assert.equal(book.read(s.line).best, 13.5);
  assert.equal(book.read(s.line, true).best, 10);
  s.phase = "lost";
  s.clock = 2;
  book.save(s);
  assert.equal(book.read(s.line, true).best, 10);
});
