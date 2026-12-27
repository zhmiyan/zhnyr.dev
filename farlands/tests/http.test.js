import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as server from '../server/app.js';

test('pinned ES modules work under the subpath; saves, server and dev assets remain private', async (t) => {
  assert.ok(server.launch, 'no HTTP binding');
  const app = await server.launch({ port: 0, file: ':memory:' });
  t.after(() => app.close());
  const get = (suffix) => fetch(`http://127.0.0.1:${app.port}/farlands/` + suffix);
  for (const path of [
    'ui/dev/vendor/three.module.js',
    'ui/dev/content/vale.js',
    'ui/dev/core/harvest.js',
  ]) {
    const res = await get(path);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /javascript/);
  }
  for (const path of [
    'server/main.js',
    'ui/dev/server/app.js',
    'ui/dev/.env',
    'ui/dev/%2e%2e%2f.env',
    'state/vale.sqlite',
    'ui/dev/package.json',
  ])
    assert.equal((await get(path)).status, 404);
});
