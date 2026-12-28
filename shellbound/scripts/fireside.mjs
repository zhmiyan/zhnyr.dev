import assert from 'node:assert/strict';
// Solve using only the symbols and previous tastes visible to a real cook.
function candidates(keys) {
  return keys.flatMap((a) =>
    keys.flatMap((b) => keys.filter((c) => new Set([a, b, c]).size === 3).map((c) => [a, b, c])),
  );
}
const feedback = (guess, secret) =>
  guess.map((f, i) => (secret[i] === f ? 'right' : secret.includes(f) ? 'move' : 'out'));
async function solve(a, b) {
  const keys = await a
    .locator('[data-flavor]')
    .evaluateAll((ns) => ns.map((n) => n.dataset.flavor));
  assert.equal(keys.length, 5);
  let options = candidates(keys);
  for (let n = 0; n < 5; n++) {
    const row = options[0];
    assert.ok(row);
    for (const [slot, id] of row.entries()) {
      const p = b && slot === 1 ? b : a;
      await p.tap(`[data-batch="${n}"][data-fill="${slot}"] [data-flavor="${id}"]:enabled`);
    }
    const result = a.locator(`[data-taste="${n}"]`);
    await result.waitFor();
    const marks = await result
      .locator('[data-mark]')
      .evaluateAll((ns) => ns.map((n) => n.dataset.mark));
    assert.equal(marks.length, 3);
    if (marks.every((m) => m === 'right')) {
      for (const p of b ? [a, b] : [a]) {
        await p.waitForSelector('[data-outcome=won]');
        const amount = Number(await p.getAttribute('[data-outcome]', 'data-earned'));
        assert.equal(amount, (n < 3 ? 2 : 1) + Number(!!b));
      }
      return;
    }
    options = options.filter((s) => feedback(row, s).every((m, i) => m === marks[i]));
  }
  assert.fail('no winning recipe');
}
export async function fireside(
  { open, ready, shot, close, panel, act, page, fieldFit, fit },
  pair,
) {
  const a = await open(pair ? 900 : 390, pair ? 566 : 844, true);
  let sockets = 0;
  a.on('websocket', () => sockets++);
  assert.match(await a.innerText('#title'), /Little Wanderers · v1\.5\.0/);
  const make = async (p) => {
    await p.tap('#online');
    await p.getByText('Create caravan').tap();
    await p.waitForSelector('#crew');
  };
  if (!pair) {
    await shot(a, 'night');
    await a.tap('#solo');
  } else await make(a);
  await ready(a);
  await fit(a);
  await panel(a, 'garden');
  for (const slot of [1, 0]) await a.tap(`[data-act=harvest][data-slot="${slot}"]`);
  await close(a);
  await panel(a, 'trail');
  await act(a, 'tame');
  await a.getByText('With you', { exact: true }).waitFor();
  await close(a);
  let b;
  if (pair) {
    b = await open(390, 844, true);
    await a.tap('#crew');
    const id = (await a.locator('#pages .note').first().innerText()).split(' ')[1];
    assert.match(id, /^[a-f0-9]{8}$/);
    await close(a);
    await b.bringToFront();
    await b.tap('#online');
    await b.locator('.rooms .row').filter({ hasText: id }).getByText('Join').tap();
    await b.tap('#crew');
    await act(b, 'bridge');
    await b.waitForSelector('[data-act=cross]');
    await close(b);
  }
  await a.tap('#camp');
  if (!process.env.FLAT) await a.waitForSelector('canvas[data-camp]');
  await fieldFit(a);
  await shot(a, pair ? 'camp-pair' : 'camp');
  await page(a, 'oven');
  await act(a, 'kindle');
  await a.waitForSelector('[data-flavor=oat]');
  if (b) {
    await b.waitForSelector('#camp.ping');
    await b.tap('#camp');
    await page(b, 'oven');
    await b.waitForSelector('[data-flavor=oat]');
  }
  await a.tap('[data-flavor=oat]');
  await a.waitForSelector('[data-fill="1"]');
  await act(a, 'scoop');
  await a.waitForSelector('[data-fill="0"]');
  if (!pair) {
    await a.setViewportSize({ width: 844, height: 390 });
    await fieldFit(a);
    await a.setViewportSize({ width: 390, height: 844 });
  }
  await solve(a, b);
  await shot(a, pair ? 'team-result' : 'result');
  if (pair) {
    const balances = [];
    for (const p of [a, b]) {
      balances.push(await p.getAttribute('[data-outcome]', 'data-earned'));
      await p.reload();
    }
    for (const [i, p] of [a, b].entries()) {
      await make(p);
      await p.tap('#camp');
      await p.waitForSelector(`[data-biscuits="${balances[i]}"]`);
      await p.close();
    }
    console.log(
      'A shared recipe paid both profiles exactly once and both balances survived rejoining',
    );
    return;
  }
  await page(a, 'camp');
  await act(a, 'snack');
  await a.waitForSelector('[data-hearts="1"]');
  await a.waitForSelector('[data-act=snack]:disabled');
  await close(a);
  const visit = async (id) => {
    await panel(a, 'map');
    await a.tap(`[data-act=travel][data-id=${id}]`);
    await a.waitForSelector(`#world[data-place=${id}]`);
    await a.tap('#camp');
  };
  for (const [index, id] of ['lake', 'meadow'].entries()) {
    await visit(id);
    if (await a.locator('[data-biscuits="0"]').count()) {
      await page(a, 'oven');
      await act(a, 'kindle');
      await a.waitForSelector('[data-flavor=oat]');
      await solve(a);
      await page(a, 'camp');
    }
    await act(a, 'snack');
    await a.waitForSelector(`[data-hearts="${index + 2}"]`);
    await close(a);
  }
  await a.reload();
  await a.tap('#solo');
  await ready(a);
  await a.setViewportSize({ width: 1040, height: 680 });
  await a.tap('#camp');
  await a.waitForSelector('[data-hearts="3"]');
  if (!process.env.FLAT) await a.waitForSelector('canvas[data-camp=meadow]');
  await shot(a, 'pip');
  await page(a, 'stories');
  assert.equal(await a.locator('[data-story=meadow] p').count(), 3);
  await close(a);
  assert.equal(sockets, 0);
  await a.close();
  console.log(
    'Earned Pip, cooked by visible clues, three chapters, charm and mastery restored; zero solo sockets',
  );
}
