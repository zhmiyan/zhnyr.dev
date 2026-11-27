import { newShift } from "../game/shift.js";
import { guide } from "../game/guide.js";
import test from "node:test";
import assert from "node:assert/strict";
test("the guide changes from teaching the dash to naming the actual delivery point", () => {
  const s = newShift();
  assert.match(guide(s).text, /dash/i);
  s.rings.push({ r: 2.85, spent: false });
  assert.equal(guide(s).timing, true);
  s.note = true;
  assert.match(guide(s).text, /Copper Steps/);
  s.lit = 3;
  s.phase = "boarding";
  assert.match(guide(s).text, /board/i);
});
