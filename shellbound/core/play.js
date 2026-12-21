import { actions } from './home.js';
import { lookup, check } from './rules.js';
// Work on a draft: invalid commands and failed commits cannot leave partial changes.
export function play(state, seat, cmd, now, draw) {
  const next = structuredClone(state);
  check(next.homes[seat] && cmd && typeof cmd === 'object');
  next.notice = lookup(actions, cmd.type)(next.homes[seat], cmd, now, draw);
  return next;
}
