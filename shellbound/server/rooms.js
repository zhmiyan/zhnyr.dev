import { departMine } from '../core/mining.js';
import { departDive } from '../core/diving.js';
import { airView, departSky } from '../core/sky.js';
import { departCafe } from '../core/cafe.js';
import { departDrift } from '../core/drift.js';
import { departDerby } from '../core/derby.js';
import { departScouts, scoutView } from '../core/scouts.js';
import { departOven } from '../core/oven.js';
import { departWalk } from '../core/walk.js';
import { randomBytes } from 'node:crypto';
import { play, room, view } from '../core/play.js';
import { check } from '../core/rules.js';
import { departSandbar } from '../core/sandbar.js';
import { departFlight } from '../core/flight.js';

// Single writer per journal. Membership and transient puzzles live only in this process.
export function directory(store, draw) {
  const rooms = new Map(),
    active = new Set();
  function publish(r, actor, notice) {
    r.members.forEach((m, i) =>
      m.send({
        kind: 'state',
        room: r.id,
        now: Date.now(),
        ...view(r.state, i),
        notice: i === actor || actor === null ? notice : null,
      }),
    );
  }
  function join(member, id) {
    check(!active.has(member.key), 'This village is already open in another tab.');
    const home = store.load(member.key, Date.now());
    let r;
    if (id === undefined) {
      check(rooms.size < 48, 'All trails are busy.');
      do {
        id = randomBytes(4).toString('hex');
      } while (rooms.has(id));
      r = { id, members: [], state: room([]) };
      rooms.set(id, r);
    } else {
      r = rooms.get(id);
      check(r?.members.length === 1, 'That caravan is no longer open.');
    }
    active.add(member.key);
    r.members.push(member);
    r.state.homes.push(home);
    publish(r, null, r.members.length === 2 ? 'Your neighbor has arrived!' : 'Caravan open.');
    return {
      act(cmd) {
        const seat = r.members.indexOf(member);
        const next = play(r.state, seat, cmd, Date.now(), draw);
        // Motion carries no durable changes and must never cause a journal write or modal repaint.
        if (cmd.type === 'soar') {
          r.state = next;
          r.members.forEach((m, i) => {
            if (next.pilots[i] && (seat === i || next.linked))
              m.send({ kind: 'wind', airship: airView(next, i) });
          });
          return;
        }
        if (cmd.type === 'pace') {
          r.state = next;
          r.members.forEach((m, i) => {
            if (next.roam.players[i]) m.send({ kind: 'motion', roam: scoutView(next.roam, i) });
          });
          return;
        }
        const dirty = next.homes.flatMap((h, i) =>
          JSON.stringify(h) !== JSON.stringify(r.state.homes[i]) ? [i] : [],
        );
        if (dirty.length)
          store.save(
            dirty.map((i) => r.members[i].key),
            dirty.map((i) => next.homes[i]),
          );
        r.state = next;
        const shared =
          [
            'bridge',
            'offer',
            'accept',
            'postcard',
            'chart',
            'dig',
            'cancel',
            'enter',
            'flip',
            'launch',
            'steer',
          ].includes(cmd.type) ||
          (cmd.type === 'takeTicket' && cmd.team) ||
          (cmd.type === 'driftOut' && cmd.pair) ||
          (cmd.type === 'lineUp' && cmd.mode === 'duel') ||
          (cmd.type === 'digIn' && cmd.pair) ||
          (cmd.type === 'submerge' && cmd.pair) ||
          cmd.type === 'mantel' ||
          (cmd.type === 'wish' && r.state.visiting[seat]);
        publish(r, shared ? null : seat, next.notice);
      },
      leave() {
        active.delete(member.key);
        const seat = r.members.indexOf(member);
        r.members.splice(seat, 1);
        r.state.homes.splice(seat, 1);
        if (!r.members.length) {
          rooms.delete(r.id);
          return;
        }
        r.state.poses = [r.state.poses[1 - seat], 'sit'];
        departMine(r.state, seat);
        departDive(r.state, seat);
        departSky(r.state, seat);
        departCafe(r.state, seat);
        departDrift(r.state, seat);
        departDerby(r.state, seat);
        departScouts(r.state, seat);
        departOven(r.state, seat);
        departWalk(r.state, seat);
        departFlight(r.state, seat);
        departSandbar(r.state, seat);
        Object.assign(r.state, { linked: false, visiting: [false, false], offer: null });
        publish(r, null, 'Your neighbor left. The trail is still open.');
      },
    };
  }
  return {
    join,
    list: () =>
      Array.from(rooms.values())
        .filter((r) => r.members.length === 1)
        .map(({ id }) => ({ id })),
    count: () => active.size,
  };
}
