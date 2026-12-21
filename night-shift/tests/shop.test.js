import test from "node:test";
import assert from "node:assert/strict";
import { SHOP, PROPS, STANDS } from "../core/shop.js";
import * as geo from "../core/space.js";
const aim = (pos, p) => {
  const v = [p.x - pos.x, p.base + p.h / 2 - SHOP.eye, p.z - pos.z];
  const d = Math.hypot(...v);
  return v.map((n) => n / d);
};
test("all 12 unique products can be tagged from their facing aisle, but a counter blocks a low pick", () => {
  assert.equal(typeof geo.pick, "function", "shared picking implemented");
  assert.equal(new Set(PROPS.map((p) => p.id)).size, 12);
  for (const stand of STANDS) {
    const items = PROPS.filter((p) => p.zone === stand.name);
    assert.equal(
      new Set(items.map((p) => p.kind + ":" + p.flavor)).size,
      4,
      "neighboring packs have distinct designs",
    );
    assert.ok(
      items.every((item) => item.h <= 0.64 && item.w <= 0.48),
      "display packs fit the shelving",
    );
  }
  for (const p of PROPS) {
    const position =
      p.id[0] === "B"
        ? { x: p.x, z: p.z + 2.2 }
        : { x: p.x - Math.sign(p.x) * 2.2, z: p.z };
    assert.equal(geo.pick(position, aim(position, p)), p.id);
  }
  assert.equal(geo.pick(SHOP.spawn, [0, -1, 0]), null);
});
test("walking cannot clip a display or the walls; diagonal speed is bounded", () => {
  const pos = { ...SHOP.spawn },
    d = geo.walk(pos, { side: 1, front: 1, yaw: 0 }, 0.1);
  assert.ok(Math.hypot(d.x - pos.x, d.z - pos.z) <= 0.341);
  let a = pos;
  for (let i = 0; i < 200; i++)
    a = geo.walk(a, { side: 0, front: 1, yaw: 0 }, 0.05);
  assert.ok(a.z > STANDS[1].z + STANDS[1].d / 2 && a.z < -2);
  let b = pos;
  for (let i = 0; i < 200; i++)
    b = geo.walk(b, { side: 0, front: -1, yaw: 0 }, 0.05);
  assert.ok(b.z < SHOP.half && b.z > pos.z);
});
test("the produce endcaps and register are solid, with a clear center lane", () => {
  function across(pos, side) {
    for (let i = 0; i < 50; i++)
      pos = geo.walk(pos, { side, front: 0, yaw: 0 }, 0.025);
    return Math.abs(pos.x);
  }
  for (const side of [-1, 1]) {
    const endcap = across({ x: 0, z: 1.5 }, side);
    assert.ok(endcap > 1 && endcap < 1.6, `endcap at ${endcap}`);
  }
  // A hunter walking through the rear alley needs more than a sliver of clearance.
  assert.ok(across({ x: 0, z: -4.25 }, 1) > 3, "rear aisle blocked");
  const till = across(SHOP.spawn, 1);
  assert.ok(till > 1.7 && till < 2.3);
  assert.equal(geo.pick(SHOP.spawn, aim(SHOP.spawn, PROPS[5])), "B2");
});
