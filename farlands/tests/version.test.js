import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import pkg from '../package.json' with { type: 'json' };

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('each shipped Farlands revision has a distinct version, newest first', () => {
  const releases = Array.from(read('ROADMAP.md').matchAll(/^## v(\d+\.\d+\.\d+) · /gm), (m) => m[1]);
  assert.equal(releases[0], pkg.version, 'record the current release at the top of the ledger');
  for (let i = 1; i < releases.length; i++) {
    const previous = releases[i].split('.').map(Number);
    const current = releases[i - 1].split('.').map(Number);
    const changed = current.findIndex((part, j) => part !== previous[j]);
    assert.ok(changed >= 0, `version reused: v${releases[i]}`);
    assert.ok(current[changed] > previous[changed], 'release versions must increase');
    assert.ok(current.slice(changed + 1).every((part) => part === 0), 'reset lower version fields');
  }
});

test('package, lockfile, loading screen, field guide and README agree', () => {
  const lock = JSON.parse(read('package-lock.json'));
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[''].version, pkg.version);
  const label = `v${pkg.version}`;
  const html = read('index.html');
  assert.ok(html.includes(`<small>${label}</small>`));
  assert.ok(html.includes(`${label}</footer>`));
  assert.equal(read('README.md').split('\n')[0], `# Farlands · ${label}`);
});
