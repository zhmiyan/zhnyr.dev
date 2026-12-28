import { createServer } from 'node:http';
import pkg from '../package.json' with { type: 'json' };
import { randomBytes, randomInt } from 'node:crypto';
import { once } from 'node:events';
import { WebSocketServer, WebSocket } from 'ws';
import { vale } from '../content/vale.js';
import { createPlayer, validate } from '../core/harvest.js';
import { openStore } from './store.js';
import { base, frontend } from './assets.js';
import { realm, capacity } from './realm.js';

const cookie = (req) =>
  /(?:^|; *)farlands_id=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
const send = (socket, data) => {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data));
};
const name = () =>
  ['Finch', 'Hare', 'Fern', 'Wren', 'Sage', 'Robin'][randomInt(6)] + ' ' + randomInt(100, 1000);

export async function launch({
  port = 17991,
  file = ':memory:',
  origin,
  revision = 'dev',
  book = vale,
  skyClock,
} = {}) {
  validate(book);
  const store = openStore(file),
    world = realm(book, store, undefined, skyClock),
    view = frontend(revision);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false });
  let allowed;
  const server = createServer((req, res) => {
    const path = req.url.split('?')[0];
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    if (path === base + 'session' && req.method === 'POST') {
      if (req.headers.origin !== allowed) return res.writeHead(403).end();
      try {
        let id = cookie(req);
        if (!id || !store.load(id)) {
          if (world.players.size >= capacity) return res.writeHead(503).end();
          id = randomBytes(32).toString('hex');
          store.save(id, createPlayer(book, name()));
        }
        res.setHeader(
          'Set-Cookie',
          `farlands_id=${id}; HttpOnly; SameSite=Strict; Path=${base}; Max-Age=31536000${allowed.startsWith('https:') ? '; Secure' : ''}`,
        );
        return res.writeHead(204).end();
      } catch (e) {
        console.error('Save unavailable', e.message);
        return res.writeHead(503).end();
      }
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(404).end();
    if (path === base + 'health')
      return res
        .writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify({ version: pkg.version, revision }));
    if (path === base.slice(0, -1)) return res.writeHead(308, { Location: base }).end();
    view(path, res).catch((e) => {
      console.error('Read failed', e.message);
      res.writeHead(500).end();
    });
  });
  server.on('upgrade', (req, socket, head) => {
    socket.on('error', () => socket.destroy());
    const id = cookie(req);
    if (!id || req.url !== base + 'socket' || req.headers.origin !== allowed)
      return socket.destroy();
    let player;
    try {
      player = store.load(id);
    } catch (e) {
      console.error('Save read failed', e.message);
    }
    if (!player) return socket.destroy();
    wss.handleUpgrade(req, socket, head, (ws) => {
      ws.on('error', () => ws.terminate());
      if (world.players.has(id) || world.players.size >= capacity) {
        const type = world.players.has(id) ? 'busy' : 'full';
        send(ws, { type });
        ws.close(1008, type);
        return;
      }
      const actor = world.enter(id, player);
      ws.actor = actor;
      ws.alive = true;
      ws.on('pong', () => {
        ws.alive = true;
      });
      ws.on('close', () => {
        try {
          world.leave(actor);
        } catch (e) {
          console.error('Final checkpoint failed', e.message);
        }
      });
      let limit = 60,
        window = Date.now();
      ws.on('message', (data, binary) => {
        const now = Date.now();
        if (now - window >= 1000) {
          limit = 60;
          window = now;
        }
        if (binary || --limit < 0) return ws.close(1008);
        let command;
        try {
          command = JSON.parse(data);
        } catch {
          return ws.close(1007);
        }
        if (!command || typeof command !== 'object') return;
        if (command.type === 'ping' && Number.isSafeInteger(command.nonce)) {
          send(ws, { type: 'pong', nonce: command.nonce });
          return;
        }
        if (command.type === 'move') return ws.close(1008, 'Refresh Farlands');
        try {
          const event = world.act(actor, command, now);
          if (event) {
            send(ws, world.snapshot(actor, now));
            send(ws, event);
          }
        } catch (e) {
          console.error('Action failed', e.message);
          if (command.type === 'walk') return ws.close(1011, 'Movement unavailable');
          send(ws, { type: 'error', message: 'Could not save. Try again.' });
        }
      });
      send(ws, world.snapshot(actor, Date.now()));
    });
  });
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  port = server.address().port;
  allowed = origin || `http://127.0.0.1:${port}`;
  let n = 0;
  const timer = setInterval(() => {
    if (!wss.clients.size) return;
    const now = Date.now();
    n++;
    try {
      world.tick(now);
    } catch (e) {
      console.error('Checkpoint failed', e.message);
    }
    for (const ws of wss.clients) {
      if (ws.readyState !== WebSocket.OPEN || !ws.actor) continue;
      if (n % 400 === 0) {
        if (!ws.alive) {
          ws.terminate();
          continue;
        }
        ws.alive = false;
        ws.ping();
      }
      if (n % 2 === 0 && ws.bufferedAmount < 65536) send(ws, world.snapshot(ws.actor, now));
    }
  }, 50);
  return {
    port,
    async close() {
      clearInterval(timer);
      const stopped = new Promise((r) => server.close(r));
      const ended = new Promise((r) => wss.close(r));
      for (const ws of wss.clients) ws.terminate();
      await Promise.all([stopped, ended]);
      store.close();
    },
  };
}
