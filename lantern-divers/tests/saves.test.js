import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Store } from "../server/store.js";
test("versioned journal survives reopening; crew writes are atomic and guest tokens are not profile IDs", () => {
  assert.equal(typeof Store, "function");
  const f = mkdtempSync(join(tmpdir(), "ld-save-"));
  try {
    let s = new Store(join(f, "game.sqlite"));
    const a = s.create(),
      b = s.create();
    assert.notEqual(a.token, a.key);
    assert.equal(s.session("not a token"), null);
    const p = { ...a.profile, pearls: 3, completed: ["tideglass/bell"] };
    s.commit([[a.key, p]]);
    assert.throws(() =>
      s.commit([
        [a.key, { ...p, pearls: 1 }],
        [b.key, { ...p, v: 9 }],
      ]),
    );
    s.close();
    s = new Store(join(f, "game.sqlite"));
    assert.deepEqual(s.session(a.token).profile, p);
    assert.equal(s.session(b.token).profile.pearls, 0);
    s.close();
  } finally {
    rmSync(f, { recursive: true, force: true });
  }
});
