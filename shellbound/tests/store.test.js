import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../server/store.js';
test('online backup restores independently and a failed second write rolls the first back', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'shell-')),
    copy = join(dir, 'backup.sqlite');
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const db = openStore(join(dir, 'game.sqlite'));
  const a = db.load('a', 0),
    b = db.load('b', 0);
  a.bag.wood = 1;
  b.bag.reed = 2;
  db.save(['a', 'b'], [a, b]);
  await db.backup(copy);
  a.bag.wood = 5;
  assert.throws(() => db.save(['a', 'b'], [a, null]));
  assert.equal(db.load('a').bag.wood, 1);
  db.save(['a'], [a]);
  db.close();
  const other = openStore(copy);
  assert.equal(other.load('a').bag.wood, 1);
  assert.equal(other.load('b').bag.reed, 2);
  other.close();
});
