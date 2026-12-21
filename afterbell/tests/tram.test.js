import test from "node:test";
import assert from "node:assert/strict";
import { makeTram, mat } from "../client/models.js";
import { tours } from "../game/express.js";
test("a painted tram swaps only its own panels and can return to copper", (t) => {
  const context = { fillRect() {}, strokeRect() {}, fillText() {} };
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };
  t.after(() => {
    delete globalThis.document;
  });
  const tram = makeTram(),
    flood = mat(0xc96337);
  const panel = tram.children.find((c) => c.material === flood);
  const roof = tram.children.find((c) => c.material === mat(0x286e67));
  for (const tour of Object.values(tours)) {
    tram.paint(tour);
    assert.equal(panel.material.color.getHex(), tour.body);
    assert.equal(roof.material.color.getHex(), tour.roof);
    assert.equal(flood.color.getHex(), 0xc96337);
  }
  tram.paint();
  assert.equal(panel.material, flood);
  assert.equal(roof.material, mat(0x286e67));
});
