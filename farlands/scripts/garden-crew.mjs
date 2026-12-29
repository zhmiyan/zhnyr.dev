// Two real profiles. No artificial clock, preloaded inventory or public database.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { travelers } from './travelers.mjs';
import { launch } from '../server/app.js';
const home = await mkdtemp(join(tmpdir(), 'garden-crew-')),
  file = join(home, 'town.sqlite');
let crew,
  app,
  port = 0;
const start = async () => {
  app = await launch({ file, port });
  port = app.port;
  crew = travelers(app);
};
const finish = async () => {
  for (const p of crew.sessions)
    if (p.ws.readyState === 1) {
      const gone = once(p.ws, 'close');
      p.ws.close();
      await gone;
    }
  await app.close();
  app = null;
};
const farm = (p, op, extra = {}, expect = 'notice') =>
  p.action(
    { type: 'farm', id: 'honeyfield', op, bed: 0, rev: p.state.me.farm?.rev ?? 0, ...extra },
    expect,
  );
try {
  await start();
  const [a, b] = await Promise.all([crew.connect(), crew.connect()]);
  await farm(a, 'sow', { seed: 'radish' }, 'error');
  await Promise.all(
    [a, b].map(async (p) => {
      await p.go('z', 16.8);
      await p.go('x', 5.6);
    }),
  );
  await farm(a, 'sow', { seed: 'radish' });
  await farm(b, 'sow', { seed: 'carrot' });
  await farm(b, 'pollinate', { host: a.state.number, rev: 1 }, 'error');
  await farm(a, 'share', { open: true });
  await b.wait((s) => s.gardeners.length === 1);
  const target = { host: a.state.number, rev: b.state.gardeners[0].rev };
  await farm(b, 'pollinate', target);
  await farm(b, 'pollinate', target, 'error');
  await a.wait((s) => s.me.farm.beds[0].helped);
  await farm(a, 'water');
  const fruit = a.state.me.farm.beds[0],
    cookie = a.cookie,
    guest = b.cookie;
  assert.ok(fruit.watered && fruit.helped);
  assert.ok(!('farm' in b.state.others[0]));
  await farm(a, 'harvest', {}, 'error');
  await finish();
  await start();
  const aa = await crew.connect(cookie),
    bb = await crew.connect(guest);
  assert.deepEqual(aa.state.me.farm.beds[0], fruit);
  assert.equal(aa.state.sharing, false);
  assert.equal(bb.state.me.farm.beds[0].seed, 'carrot');
  assert.deepEqual(bb.state.gardeners, []);
  await aa.wait((s) => s.now >= fruit.due, 40000);
  const rev = aa.state.me.farm.rev;
  await farm(aa, 'harvest', { rev });
  await farm(aa, 'harvest', { rev }, 'error');
  assert.deepEqual(aa.state.me.bag, { radish: 3 });
  assert.equal(aa.state.me.xp.farming, 15);
  assert.deepEqual(bb.state.me.bag, {});
  await finish();
  await start();
  const saved = await crew.connect(cookie);
  assert.equal(saved.state.me.bag.radish, 3);
  assert.equal(saved.state.me.farm.beds[0], null);
  console.log(
    'Two gardeners: separate crops, opt-in, once-only pollination, watering and actual elapsed time. Two cold restarts retained one harvest of three, no guest loot.',
  );
} finally {
  if (app) await finish();
  await rm(home, { recursive: true, force: true });
}
