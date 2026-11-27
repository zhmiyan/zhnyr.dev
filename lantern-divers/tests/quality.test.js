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
