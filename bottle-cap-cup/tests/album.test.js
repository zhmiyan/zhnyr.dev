import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../core/table.js";
test("punch card: best rings then fewest shots; duplicate trips and bad saves cannot supply stamps", () => {
  assert.equal(typeof T.restore, "function");
  let a = T.restore("{bad");
  assert.deepEqual(a, { best: {}, foil: 0 });
  a = T.restore(
    JSON.stringify({
      foil: 3,
      best: { pier: { score: 5, shots: -1 }, oops: { score: 5, shots: 1 } },
    }),
  );
  assert.equal(T.stamps(a), 0);
  assert.equal(a.foil, 0);
  const result = {
    mode: "run",
    layout: 3,
    phase: "result",
    winners: [0],
    scores: [3],
    used: [2],
  };
  assert.equal(T.punch(a, { ...result, winners: [] }), null);
  assert.equal(T.punch(a, { ...result, mode: "party" }), null);
  assert.equal(T.punch(a, result).name, "Sapphire");
  assert.equal(T.punch(a, result), null);
  T.punch(a, { ...result, scores: [1], used: [1] });
  assert.equal(a.best.pier.score, 3);
  T.punch(a, { ...result, used: [1] });
  assert.equal(a.best.pier.shots, 1);
  for (const [i, t] of T.STOPS.entries())
    T.punch(a, { ...result, layout: i + 3 });
  assert.equal(T.stamps(a), 6);
  a.foil = 3;
  assert.deepEqual(T.restore(JSON.stringify(a)), a);
});
