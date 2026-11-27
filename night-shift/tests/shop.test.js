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
