import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { openStore } from './store.js';
import { directory } from './rooms.js';
import { journalVersion } from '../core/save.js';
import { RuleError, check } from '../core/rules.js';

import pkg from '../package.json' with { type: 'json' };
const base = '/shellbound/';
const identity = (req) => req.headers.cookie?.match(/(?:^|;\s*)sb_home=([a-f0-9]{64})(?:;|$)/)?.[1];
export function createService({ dbPath, origin, draw = Math.random, serve }) {
  const store = openStore(dbPath),
    rooms = directory(store, draw);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false });
  const trusted = (req) => req.headers.origin === (origin ?? `http://${req.headers.host}`);
  const http = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const path = req.url.split('?')[0];
    if (path === base + 'session' && req.method === 'POST' && trusted(req)) {
      const id = identity(req) ?? randomBytes(32).toString('hex');
      res.setHeader(
        'Set-Cookie',
        `sb_home=${id}; HttpOnly; SameSite=Strict; Path=${base}; Max-Age=31536000${origin?.startsWith('https:') ? '; Secure' : ''}`,
      );
      res.writeHead(204).end();
      return;
    }
    if (req.method === 'GET' && [base + 'rooms', base + 'health'].includes(path)) {
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify(
          path.endsWith('rooms')
            ? rooms.list()
            : { ok: true, playing: rooms.count(), version: pkg.version },
        ),
      );
      return;
    }
    if (serve && serve(path, res)) return;
    res.writeHead(404).end();
  });
  http.on('upgrade', (req, socket, head) => {
    const key = identity(req);
    if (!trusted(req) || !key || req.url !== base + 'socket' || wss.clients.size >= 112)
      return socket.destroy();
    wss.handleUpgrade(req, socket, head, (ws) => {
      let session,
        deadline = 0,
        count = 0;
      const send = (data) => {
        if (ws.bufferedAmount > 65536) return ws.terminate();
        if (ws.readyState === 1) ws.send(JSON.stringify(data));
      };
      const timer = setTimeout(() => {
        if (!session) ws.close();
      }, 8000);
      ws.alive = true;
      ws.on('pong', () => (ws.alive = true));
      ws.on('error', () => ws.terminate());
      ws.on('close', () => {
        clearTimeout(timer);
        session?.leave();
      });
      ws.on('message', (data, binary) => {
        const now = Date.now();
        if (now >= deadline) {
          count = 0;
          deadline = now + 1000;
        }
        if (binary || ++count > 18) return ws.close(1008);
        try {
          const cmd = JSON.parse(data);
          if (session) return session.act(cmd);
          check(cmd?.type === 'start');
          check(cmd.version === journalVersion, 'Refresh Shellbound to load the latest caravan.');
          session = rooms.join({ key, send }, cmd.id);
        } catch (e) {
          if (!(e instanceof RuleError || e instanceof SyntaxError))
            console.error('Journal error', e.code ?? e.name);
          send({
            kind: 'error',
            notice:
              e instanceof RuleError
                ? e.message
                : 'Unable to complete that action. Your last save was kept.',
          });
        }
      });
    });
  });
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) ws.terminate();
      else {
        ws.alive = false;
        ws.ping();
      }
    }
  }, 25000);
  http.on('close', () => {
    clearInterval(heartbeat);
    wss.close();
    store.close();
  });
  return http;
}
