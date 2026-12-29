import { distance } from '../core/harvest.js';
import { lock } from '../core/threads.js';
import { roomAt } from '../world/village.js';
const error = (message) => ({ type: 'error', message });
const notice = (message) => ({ type: 'notice', message });
// Only actor records reference partners. Never put a ticket or room identity in the journal.
export function gestures(book, players, clock, section = () => null) {
  let serial = 0;
  function clear(a) {
    const link = a.link;
    if (!link) return;
    for (const p of link.members) if (p.link === link) p.link = null;
  }
  function nearby(a, b) {
    const p = a.player.pos,
      q = b.player.pos,
      d = distance(p, q);
    return (
      d >= 0.85 &&
      d <= 4 &&
      section(p) === section(q) &&
      roomAt(p, book.buildings) === roomAt(q, book.buildings)
    );
  }
  function settle(a) {
    const link = a.link;
    if (!link) return;
    const [first, second] = link.members;
    if (clock() >= link.until || (second && !nearby(first, second))) clear(a);
  }
  function invite(a) {
    const link = a.link;
    if (!link?.ticket) return null;
    const [from, to] = link.members,
      other = a === from ? to : from;
    return {
      ticket: link.ticket,
      incoming: a === to,
      name: other.player.name,
      number: other.number,
      remaining: Math.max(0, link.until - clock()),
    };
  }
  function pose(a) {
    const move = a.link?.pose;
    if (!move) return null;
    if (a.link.members.length === 1) return move;
    const other = a.link.members.find((b) => b !== a),
      p = a.player.pos,
      q = other.player.pos;
    return {
      ...move,
      angle: Math.atan2(p.x - q.x, p.z - q.z),
      side: a === a.link.members[0] ? 1 : -1,
    };
  }
  function act(a, { type, id, number, ticket }, now) {
    settle(a);
    const at = clock();
    if (type === 'decline' || type === 'accept') {
      const link = a.link;
      if (!link?.ticket || ticket !== link.ticket) return error('That invitation has ended.');
      if (type === 'decline') {
        clear(a);
        return notice('Invitation closed');
      }
      if (link.members[1] !== a) return error('Only the invited traveler can accept.');
      if (link.members.some((p) => p.job || p.moving || players.get(p.id) !== p)) {
        clear(a);
        return error('Both travelers must be standing nearby.');
      }
      a.link = link.members[0].link = {
        members: link.members,
        pose: { id: 'duet', start: now },
        until: at + book.gestures.duet.ms,
      };
      return notice(book.gestures.duet.label);
    }
    if (type === 'stopGesture') {
      clear(a);
      return notice('Gesture ended');
    }
    if (a.job || a.moving) return error('Stand still and finish your activity first.');
    if (type === 'emote') {
      const g = typeof id === 'string' && Object.hasOwn(book.gestures, id) && book.gestures[id];
      if (!g || g.paired || lock(book, a.player, g)) return error('That gesture is unavailable.');
      if (at < a.emoteAt) return error('One moment — try again.');
      clear(a);
      a.emoteAt = at + 350;
      a.link = { members: [a], pose: { id, start: now }, until: at + g.ms };
      return notice(g.label);
    }
    const b = [...players.values()].find((p) => p.number === number);
    if (!b || b === a || !nearby(a, b)) return error('Stand 1–4 m apart in the same room.');
    settle(b);
    if (a.link || b.link || b.moving || b.job) return error('Wait until both travelers are free.');
    if (at < a.inviteAt || at < b.receiveAt) return error('Give the next dance a few seconds.');
    a.inviteAt = at + 8000;
    b.receiveAt = at + 5000;
    a.link = b.link = { members: [a, b], ticket: ++serial, until: at + 15000 };
    return notice('Dance invitation sent');
  }
  return { act, clear, settle, invite, pose };
}
