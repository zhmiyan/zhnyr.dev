import test from "node:test";
import assert from "node:assert/strict";
import { catchBand } from "../game/pulse.js";
test("dashing across a wave catches a note even when the narrow band lies between steps", () => {
  assert.equal(catchBand(2.1, 1.3, 1.6, 1.7, true), true);
  assert.equal(catchBand(2.1, 1.3, 1.6, 1.7, false), false);
  assert.equal(catchBand(5, 4.3, 1.6, 1.7, true), false);
});
