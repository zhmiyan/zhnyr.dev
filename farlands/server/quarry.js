import { randomUUID } from 'node:crypto';
import { puzzle, patterns, permission, trace, turn, dig, cut } from '../core/quarry.js';
import { reachable } from '../world/village.js';
const reject = (message) => ({ type: 'error', message });
const notice = (message) => ({ type: 'notice', message });
// The grid belongs to the room. Editor numbers are ephemeral, never save IDs.
export function mines(book, store, players) {
  const veins = book.stations.filter((s) => s.kind === 'vein');
  const wheel = book.stations.find((s) => s.id === book.quarry.wheel);
  const rounds = new Map();
  const near = (a, s) => reachable(a.player.pos, s, book.buildings);
  function current(id, now) {
    let b = rounds.get(id);
    if (!b || (b.until && b.until <= now)) {
      const layout = Math.floor(Math.random() * patterns.length);
      b = {
        ...puzzle(layout, Math.random() < 0.5),
        id,
        rev: 0,
        round: randomUUID(),
        until: 0,
        editors: Array(16).fill(null),
        team: [],
      };
      rounds.set(id, b);
    }
    return b;
  }
  function depart(a, leaving = false) {
    for (const site of veins) {
      const b = rounds.get(site.id);
      if (!b || b.until || (!leaving && near(a, site)) || !b.editors.includes(a.number)) continue;
      // Keep the light connected, but do not keep a departing player's seat.
      b.editors = b.editors.map((n) => (n === a.number ? null : n));
      b.team = b.team.filter((n) => n !== a.number);
      if (!b.editors.some(Boolean)) rounds.delete(site.id);
    }
  }
  function view(a, now) {
    const site = veins.find((s) => near(a, s));
    if (!site) return null;
    const { editors, ...publicBoard } = current(site.id, now);
    return publicBoard;
  }
  function act(a, cmd, now) {
    if (players.get(a.id) !== a || a.job) return reject('Finish your activity first.');
    if (cmd.id === wheel.id) {
      if (!near(a, wheel)) return reject('Visit Facet House.');
      const result = cut(book, a.player, cmd);
      if (result.error) return reject(result.error);
      store.save(a.id, result.player);
      a.player = result.player;
      return notice(result.message);
    }
    const site = veins.find((s) => s.id === cmd.id);
    if (!site || !near(a, site) || cmd.op !== 'turn') return reject('Stand by a crystal seam.');
    const no = permission(book, a.player, cmd.id);
    if (no) return reject(no);
    const b = current(cmd.id, now);
    if (b.until || cmd.round !== b.round || cmd.rev !== b.rev)
      return reject('The seam changed. Follow the new light.');
    const next = turn(b, cmd.tile);
    if (!next) return reject('Choose an unlit channel.');
    next.rev++;
    next.editors = b.editors.slice();
    next.editors[cmd.tile] = a.number;
    const { lit, size } = trace(next);
    const ids = new Set(lit.map((i) => next.editors[i]));
    const crew = [...players.values()].filter(
      (p) => ids.has(p.number) && near(p, site) && !p.job && !permission(book, p.player, site.id),
    );
    next.team = crew.map((p) => p.number);
    let message = '';
    if (lit.length === size) {
      // Every new player state is prepared first. Do not reveal a solve on partial failure.
      const awards = crew.map((p) => [p, dig(book, p.player, site.id, crew.length > 1)]);
      store.saveCrew(awards.map(([p, r]) => [p.id, r.player]));
      for (const [p, r] of awards) {
        p.player = r.player;
        const text = (crew.length > 1 ? 'Together! ' : '') + r.message;
        if (p === a) message = text;
        else p.report = { serial: (p.report?.serial ?? 0) + 1, message: text };
      }
      next.until = now + book.quarry.rest;
    }
    rounds.set(cmd.id, next);
    return notice(message);
  }
  return { depart, view, act };
}
