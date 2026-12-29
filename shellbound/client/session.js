import { airView } from '../core/sky.js';
import { scoutView } from '../core/scouts.js';
import { room, view, play } from '../core/play.js';
import { fresh, restore, journalVersion } from '../core/save.js';
const saveKey = 'shellbound:solo';
export function solo(update, fail) {
  let raw = localStorage.getItem(saveKey);
  let state = room([raw === null ? fresh(Date.now()) : restore(JSON.parse(raw))]);
  const save = (home) => {
    if (localStorage.getItem(saveKey) !== raw)
      throw Error('Save changed in another tab. Return to the title and reopen.');
    const next = JSON.stringify(home);
    localStorage.setItem(saveKey, next);
    raw = next;
  };
  save(state.homes[0]);
  update(view(state, 0));
  return {
    close() {},
    send(cmd) {
      try {
        const next = play(state, 0, cmd, Date.now(), Math.random);
        if (cmd.type !== 'pace' && cmd.type !== 'soar') save(next.homes[0]);
        state = next;
      } catch (e) {
        fail(e.message);
        return;
      }
      if (cmd.type === 'soar') update({ kind: 'wind', airship: airView(state, 0) });
      else if (cmd.type === 'pace') update({ kind: 'motion', roam: scoutView(state.roam, 0) });
      else update({ ...view(state, 0), notice: state.notice });
    },
  };
}
export async function online(id, update, fail, lost) {
  const session = await fetch('session', { method: 'POST', signal: AbortSignal.timeout(9000) });
  if (!session.ok) throw Error('Caravans are unavailable. Solo still works.');
  const url = new URL('socket', location.href);
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(url);
  let playing = false,
    closed = false;
  const timeout = setTimeout(() => ws.close(), 12000);
  const close = () => {
    closed = true;
    clearTimeout(timeout);
    ws.close();
  };
  const send = (value) => {
    if (ws.readyState === 1) ws.send(JSON.stringify(value));
  };
  ws.onopen = () => send({ type: 'start', id, version: journalVersion });
  ws.onmessage = (event) => {
    if (closed) return;
    clearTimeout(timeout);
    const msg = JSON.parse(event.data);
    if (msg.kind === 'error') {
      if (!playing) {
        close();
        lost(msg.notice);
      } else fail(msg.notice);
      return;
    }
    playing = true;
    update(msg);
  };
  ws.onclose = () => {
    clearTimeout(timeout);
    if (!closed) lost('Caravan disconnected. Your last save is safe. Reopen a caravan to return.');
  };
  return { send, close };
}
