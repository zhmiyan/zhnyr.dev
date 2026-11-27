import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { Store } from "../server/store.js";
test("an online backup restores a banked journal independently and refuses to overwrite a backup", () => {
  const root = mkdtempSync(join(tmpdir(), "ld-bak-"));
  const src = join(root, "live.sqlite"),
    dest = join(root, "snapshot.sqlite");
  const db = new Store(src);
  let restore;
  try {
    const g = db.create();
    db.commit([
      [g.key, { ...g.profile, pearls: 3, completed: ["tideglass/bell"] }],
    ]);
    const run = () =>
      spawnSync(process.execPath, ["scripts/backup.mjs", src, dest], {
        encoding: "utf8",
      });
    assert.equal(run().status, 0, "online backup created");
    assert.equal(statSync(dest).mode & 0o077, 0);
    restore = new Store(dest);
    assert.deepEqual(restore.session(g.token).profile.completed, [
      "tideglass/bell",
    ]);
    assert.notEqual(run().status, 0);
  } finally {
    restore?.close();
    db.close();
    rmSync(root, { recursive: true, force: true });
  }
});
