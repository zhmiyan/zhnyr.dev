import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { vale } from '../content/vale.js';
import { createPlayer, forage } from '../core/harvest.js';
import * as module from '../server/store.js';

test('a single transaction persists progress and plant cooldown; stale picks cannot spend twice', (t) => {
  assert.ok(module.openStore, 'no durable store');
  const dir = mkdtempSync(join(tmpdir(), 'vale-test-')),
    file = join(dir, 'run.sqlite');
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const now = 100,
    db = module.openStore(file);
  const p = createPlayer(vale, 'Wren');
  const site = { id: 'a', x: 1, z: 5, kind: 'briar' };
  const picked = forage(vale, p, site, 0, now);
  db.save('other', p);
  assert.equal(db.commit('owner', picked.player, site.id, picked.until, now), true);
  assert.equal(db.commit('other', picked.player, site.id, picked.until, now), false);
  db.close();
  const restored = module.openStore(file);
  t.after(() => restored.close());
  assert.deepEqual(restored.load('other'), p);
  assert.deepEqual(restored.load('owner'), picked.player);
  assert.equal(restored.delays(now).get(site.id), picked.until);
  assert.equal(restored.delays(picked.until).size, 0);
});
