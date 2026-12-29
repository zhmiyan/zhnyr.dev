import test from "node:test";
import assert from "node:assert/strict";
import { favorites } from "../client/pins.js";
import { records } from "../client/pass.js";
import { depart } from "../game/express.js";
import { equip } from "../game/loadout.js";
import { tickCrew, seatView } from "../game/shift.js";
function db() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
}
test("pinning a blueprint is atomic, keeps single pins and never unlocks gear", () => {
  const store = db(),
    p = favorites(store);
  p.toggle("fox");
  p.toggle("owl");
  p.toggle("ward");
  assert.equal(p.pair("orbit"), false);
  assert.deepEqual(p.read(), ["fox", "owl", "ward"]);
  assert.equal(p.pair("constructor"), false);
  p.toggle("ward");
  assert.ok(p.pair("orbit"));
  assert.deepEqual(favorites(store).read(), ["fox", "owl", "sweep", "gyro"]);
  assert.ok(p.pair("orbit"));
  assert.deepEqual(p.read(), ["fox", "owl"]);
  p.toggle("gyro");
  assert.ok(p.pair("orbit"));
  assert.deepEqual(p.read(), ["fox", "owl", "gyro", "sweep"]);
  assert.deepEqual(records(store).workshop(), []);
});
test("solo and crew workshop seals record only boarded pairs, including bank decisions, never a partial kit", () => {
  const store = db(),
    book = records(store),
    s = depart({ role: "mica", overtime: true });
  equip(s, "gyro");
  s.phase = "won";
  s.clock = 8;
  book.save(s);
  assert.deepEqual(book.workshop(), []);
  equip(s, "sweep");
  s.phase = "lost";
  book.save(s);
  assert.deepEqual(book.workshop(), []);
  s.phase = "won";
  book.save(s);
  book.save(s);
  assert.deepEqual(records(store).workshop(), ["orbit"]);
  s.you = 3;
  equip(s, "coil");
  equip(s, "clockwork");
  book.save(s);
  assert.deepEqual(records(store).workshop(true), ["orbit", "overclock"]);
  assert.deepEqual(records(store).workshop(), ["orbit"]);
});
test("blocked storage and malformed seals are harmless", () => {
  const store = db();
  store.setItem(
    "afterbell:workshop",
    '["bad","orbit","orbit",["warm"],"constructor"]',
  );
  assert.deepEqual(records(store).workshop(), ["orbit"]);
  const b = records({
    getItem() {
      throw Error();
    },
    setItem() {
      throw Error();
    },
  });
  const s = depart({});
  s.phase = "won";
  s.clock = 15;
  equip(s, "milk");
  equip(s, "lining");
  b.save(s);
  assert.deepEqual(b.workshop(), ["warm"]);
});
test("both projections see both gadgets; one mesh pool handles changed owners and cleanup", async () => {
  const { Group } = await import("three"),
    { makeMachines } = await import("../client/machines.js"),
    { poses } = await import("../client/workshop.js");
  const scene = new Group(),
    render = makeMachines(scene);
  const s = depart({
    seats: [
      { slot: 1, role: "mica" },
      { slot: 3, role: "echo" },
    ],
  });
  tickCrew(s, { 1: { skill: true }, 3: { skill: true } });
  const a = seatView(s, 1),
    b = seatView(s, 3);
  assert.deepEqual(
    poses(a).map((v) => v.kind),
    ["sentry", "double"],
  );
  render(a, true);
  const size = scene.children.length;
  assert.ok(scene.getObjectByName("turret0").visible);
  assert.ok(scene.getObjectByName("decoy1").visible);
  render(b, false);
  assert.ok(!scene.getObjectByName("turret0").visible);
  assert.ok(scene.getObjectByName("decoy0").visible);
  assert.equal(scene.children.length, size);
  b.phase = "boarding";
  render(b, false);
  assert.ok(scene.children.every((o) => !o.visible));
});
