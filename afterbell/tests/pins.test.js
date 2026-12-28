import { test } from "node:test";
import assert from "node:assert/strict";
import { newShift } from "../game/shift.js";
import { equip } from "../game/loadout.js";
import { favorites } from "../client/pins.js";
function db() {
  const store = new Map();
  return { setItem: (k, v) => store.set(k, v), getItem: (k) => store.get(k) };
}
test("pinning across all shelves is a local shortcut, never a grant or fifth slot", () => {
  const storage = db(),
    f = favorites(storage),
    s = newShift();
  for (const k of ["owl", "stride", "milk", "mitt"]) assert.ok(f.toggle(k));
  assert.equal(f.toggle("ward"), false);
  assert.equal(f.toggle("toString"), false);
  assert.deepEqual(favorites(storage).read(), [
    "owl",
    "stride",
    "milk",
    "mitt",
  ]);
  assert.deepEqual(s.gear, []);
  f.toggle("milk");
  assert.ok(f.toggle("ward"));
  assert.deepEqual(f.read(), ["owl", "stride", "mitt", "ward"]);
  const copy = f.read();
  copy.pop();
  assert.equal(f.read().length, 4);
  f.clear();
  assert.deepEqual(favorites(storage).read(), []);
});

test("ignore duplicate and foreign ids and keep pins in memory if storage fails", () => {
  const broken = db();
  broken.setItem(
    "afterbell:pins",
    JSON.stringify([
      "bad",
      "fox",
      "fox",
      "__proto__",
      [],
      ["ward"],
      "ward",
      "stride",
      "sweep",
      "owl",
    ]),
  );
  assert.deepEqual(favorites(broken).read(), [
    "fox",
    "ward",
    "stride",
    "sweep",
  ]);
  const f = favorites({
    getItem() {
      throw Error();
    },
    setItem() {
      throw Error();
    },
  });
  f.toggle("milk");
  assert.deepEqual(f.read(), ["milk"]);
});
test("gear previews respect role and existing items without changing a run", async () => {
  const { preview } = await import("../client/pins.js");
  const s = newShift({ role: "vesper" });
  equip(s, "sweep");
  const copy = structuredClone(s);
  assert.equal(preview(s.p, "clockwork"), "Riposte 6 → 4.2s");
  assert.equal(preview(s.p, "mitt").includes("3.23 → 2.88m"), true);
  assert.match(preview(s.p, "stride"), /1.12 → 0.56s/);
  assert.deepEqual(s, copy);
  const b = newShift({ role: "bellguard" });
  assert.equal(preview(b.p, "lining"), "Hearts 6 → 8 (+2 HP)");
});
