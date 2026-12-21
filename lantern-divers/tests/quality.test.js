import test from "node:test";
import assert from "node:assert/strict";
const q = await import("../client/quality.js").catch((e) => {
  if (e.code !== "ERR_MODULE_NOT_FOUND") throw e;
  return {};
});
test("normal frames retain resolution; sustained slow drawing reduces only render pixels within a floor", () => {
  assert.equal(typeof q.quality, "function");
  const a = q.quality(1.2);
  for (let n = 0; n < 100; n++) a.observe(32);
  assert.equal(a.scale, 1.2);
  a.observe(4000);
  assert.equal(a.scale, 1.2);
  for (let n = 0; n < 200; n++) a.observe(88);
  assert.equal(a.scale, 0.65);
});

test("a single hidden-tab gap is ignored; continuous half-second frames still trigger adaptation", () => {
  const a = q.quality(1);
  a.observe(650);
  assert.equal(a.scale, 1);
  for (let i = 0; i < 13; i++) a.observe(550);
  assert.ok(a.scale < 1);
});
