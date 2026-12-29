import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import WS from 'ws';
import { createService } from '../server/app.js';
test(
  'two real sockets can swap, solve a vault, lose a host mid-offer and reopen their own journals',
  { timeout: 9000 },
  async (t) => {
    const app = createService({ dbPath: ':memory:', draw: () => 0.999 });
    app.listen(0, '127.0.0.1');
    await once(app, 'listening');
    const origin = `http://127.0.0.1:${app.address().port}`,
      base = origin + '/shellbound/';
    const clients = [];
    t.after(() => {
      for (const w of clients) w.terminate();
      app.close();
    });
    const health = await (await fetch(base + 'health')).json();
    assert.equal(health.version, '2.2.0');
    const rooms = async () => (await fetch(base + 'rooms')).json();
    async function join(id, cookie, version = 13) {
      cookie ??= (
        await fetch(base + 'session', { method: 'POST', headers: { Origin: origin } })
      ).headers
        .get('set-cookie')
        .split(';')[0];
      const w = new WS(base.replace('http', 'ws') + 'socket', {
        origin,
        headers: { Cookie: cookie },
      });
      clients.push(w);
      await once(w, 'open');
      const read = async () => JSON.parse((await once(w, 'message'))[0]);
      const act = async (type, data = {}) => {
        const p = read();
        w.send(JSON.stringify({ type, ...data }));
        return p;
      };
      const state = await act('start', { id, version });
      return { w, read, act, state, cookie };
    }
    const outdated = await join(undefined, undefined, 12);
    assert.equal(outdated.state.kind, 'error');
    assert.match(outdated.state.notice, /Refresh/);
    outdated.w.close();
    const a = await join();
    const [room] = await rooms();
    assert.equal(room.id, a.state.room);
    assert.deepEqual(Object.keys(room), ['id']);
    const seen = a.read();
    const b = await join(room.id);
    assert.ok((await seen).peer);
    assert.deepEqual(await rooms(), []);
    const both = async (source, type, data) => {
      const update = (source === a ? b : a).read();
      const message = await source.act(type, data);
      assert.equal(message.kind, 'state');
      await update;
      return message;
    };
    await both(a, 'harvest', { slot: 0 });
    await both(b, 'harvest', { slot: 1 });
    const linked = await both(a, 'bridge');
    await both(b, 'gather');
    await both(b, 'deliver', { id: 'meadow' });
    const card = { id: 'meadow', wish: 'snacks', bridge: linked.bridgeId };
    await both(b, 'postcard', card);
    assert.equal((await b.act('postcard', card)).kind, 'error');
    assert.ok((await both(b, 'cross')).visiting[1]);
    const swap = { give: 'potato', want: 'carrot' };
    const order = await both(a, 'offer', swap);
    assert.equal((await both(b, 'accept', { id: order.offer.id })).home.bag.potato, 1);
    const start = await both(a, 'enter');
    assert.ok(start.ruin.tiles.every((v) => !v));
    assert.ok(!start.ruin.deck);
    for (const i of [0, 1, 2, 3, 4]) {
      const turn = i * 2,
        id = start.ruin.id;
      await both(a, 'flip', { slot: i, id, turn });
      if (!i) assert.equal((await b.act('flip', { slot: 5, id, turn })).kind, 'error');
      await both(b, 'flip', { slot: i + 5, id, turn: turn + 1 });
    }
    await both(a, 'offer', swap);
    const left = b.read();
    a.w.close();
    const alone = await left;
    assert.equal(alone.offer, null);
    assert.ok(!alone.peer);
    assert.equal(alone.home.bag.relic, 1);
    assert.equal((await rooms())[0].id, room.id);
    const again = await join(room.id, a.cookie);
    assert.equal(again.state.home.bag.relic, 1);
    assert.equal(again.state.home.bag.pearl, 1);
    assert.deepEqual(again.state.home.inbox, [{ id: 'meadow', wish: 'snacks' }]);
    const connected = b.read();
    const bridge = await again.act('bridge');
    await connected;
    assert.notEqual(bridge.bridgeId, card.bridge);
    assert.equal((await b.act('postcard', card)).kind, 'error');
    assert.equal(again.state.home.bag.carrot, 1);
    assert.equal((await again.act('accept', { id: order.offer.id })).kind, 'error');
  },
);
