import test from "node:test";
import assert from "node:assert/strict";
import { lantern } from "../shared/lantern.js";
import { district } from "../shared/world.js";
import {
  residents,
  pocket,
  key,
  roll,
  visit,
  stamp,
  guestOf,
  menu,
  supper,
} from "../shared/pocket.js";
const kit = () => {
  const files = new Map(),
    db = {
      getItem: (k) => files.get(k) ?? null,
      setItem: (k, v) => files.set(k, v),
    },
    g = lantern(district, db),
    p = pocket(db, g);
  return { files, db, g, p };
};
function veteran(g) {
  g.found.add("jelly");
  g.bloom.opened.add("ember");
  g.nets.freed.add("saffron");
  g.film.shots.set("puffer", { stars: 1 });
  return {
    ...g,
    song: { wins: 1 },
    sky: { completed: 1 },
    twins: { total: 1 },
    ferry: { arrived: true },
  };
}
test("fresh waters need no dive; portraits, stories and prior local voyages invite residents, never grant currency", () => {
  const { g, p, files } = kit();
  assert.equal(residents.length, 13);
  assert.deepEqual(p.owned, [0, 1]);
  assert.equal(files.size, 0);
  assert.equal(p.toggle(11), false);
  g.found.add("jelly");
  g.bloom.opened.add("ember");
  g.nets.freed.add("saffron");
  g.film.shots.set("puffer", { stars: 1 });
  p.observe({
    phase: "dive",
    profile: { completed: [district.requests[0].id] },
  });
  assert.deepEqual(p.owned, [0, 1, 2, 4, 5, 6, 7]);
  assert.ok(p.toggle(7));
  assert.ok(!p.toggle(99));
  assert.equal(p.owned.includes(11), false);
  assert.deepEqual([...files.keys()], [key]);
});
test("six seats, one minimum; layout, light and decor persist, no permanent loss on removal", () => {
  const { db, g } = kit(),
    guide = veteran(g),
    q = pocket(db, guide);
  q.observe({
    phase: "dive",
    profile: { completed: [district.requests[0].id] },
  });
  assert.equal(q.toggle(0), true);
  assert.equal(q.toggle(1), false);
  for (const id of [2, 3, 4, 5, 6]) assert.ok(q.toggle(id));
  assert.equal(q.toggle(7), false);
  assert.equal(q.view.fish.length, 6);
  assert.deepEqual(
    q.owned,
    residents.slice(0, 11).map((_, i) => i),
  );
  assert.equal(q.light(2), false);
  assert.ok(q.light(1));
  assert.ok(q.place(3, 123, -77));
  assert.deepEqual(q.view.decor[3], [90, 72]);
  assert.equal(q.place(0, NaN, 5), false);
  assert.equal(q.place(5, 1, 2), false);
  const reload = pocket(db, guide);
  assert.deepEqual(reload.view, q.view);
  assert.ok(reload.place(3, null));
  assert.equal(reload.view.decor[3], null);
  assert.ok(reload.undo());
  assert.deepEqual(reload.view, q.view);
});
test("visits are bounded visual copies: no grants, profile or photos; round-trip visitor can bring one fish", () => {
  const { p, g, db } = kit(),
    q = pocket(db, veteran(g));
  q.toggle(8);
  q.place(1, 51, 89);
  const code = stamp(q.view);
  assert.match(code, /^#reef=/);
  assert.ok(code.length < 80);
  assert.deepEqual(visit(code), q.view);
  const f = kit(),
    mine = structuredClone(f.p.view);
  const seen = visit(code);
  assert.equal(f.p.toggle(8), false);
  assert.equal(guestOf(seen, 11, f.p.owned), null);
  const reply = guestOf(seen, 1, f.p.owned);
  assert.equal(seen.guest, null);
  assert.equal(visit(stamp(reply)).guest, 1);
  assert.deepEqual(f.p.view, mine);
  assert.deepEqual(f.p.owned, [0, 1]);
  assert.ok(f.p.pin(reply));
  assert.deepEqual(pocket(f.db, f.g).kept, reply);
  assert.equal(f.p.view.guest, null);
  assert.ok(f.p.pin(null));
  assert.equal(f.p.kept, null);
});
test("invalid links, duplicate IDs and corrupt saves are rejected, including unexpected numeric and nested data", () => {
  const { p, db, g, files } = kit();
  const code = stamp(p.view);
  for (const bad of [
    "",
    "#reef=javascript:alert(1)",
    null,
    code + "extra",
    code.repeat(300),
    "#reef=" + encodeURIComponent(JSON.stringify({ fish: [8] })),
  ])
    assert.equal(visit(bad), null);
  for (const fish of [
    [],
    [9, 9],
    ["1"],
    [0, 1, 2, 3, 4, 5, 6],
    [-1],
    [1.5],
    [20],
  ])
    assert.equal(stamp({ ...p.view, fish }), null);
  files.set(key, "{");
  assert.deepEqual(pocket(db, g).owned, [0, 1]);
  files.set(
    key,
    JSON.stringify({ view: { fish: [11, 99] }, star: "true", wins: 1.5 }),
  );
  assert.deepEqual(pocket(db, g).view.fish, [0, 1]);
  assert.ok(!pocket(db, g).owned.includes(11));
});
test("three orders get longer, never require a timer, and hints or mistakes only cost a star for that course", () => {
  const { p } = kit();
  const game = supper(p, () => 0.22);
  game.start();
  const prior = game.order.slice();
  assert.equal(prior.length, 2);
  assert.equal(game.serve(0), false);
  game.ready();
  assert.equal(game.serve(-1), false);
  assert.equal(game.serve((prior[0] + 1) % menu.length), "miss");
  assert.equal(game.pos, 0);
  assert.deepEqual(game.order, prior);
  for (let i = 0; i < 3; i++) {
    if (i === 1) {
      game.ready();
      game.peek();
    }
    assert.equal(game.order.length, i + 2);
    game.ready();
    for (const food of game.order.slice()) game.serve(food);
  }
  assert.equal(game.phase, "done");
  assert.equal(game.stars, 1);
  assert.equal(p.wins, 1);
  assert.ok(p.owned.includes(11));
  assert.equal(p.light(2), false);
  assert.equal(game.serve(2), false);
  assert.equal(p.wins, 1);
  game.start();
  for (let i = 0; i < 3; i++) {
    game.ready();
    for (const food of game.order.slice()) game.serve(food);
  }
  assert.equal(p.best, 3);
  assert.ok(p.light(2));
  assert.equal(p.wins, 2);
});
test("forgiving storage, stale editor and fresh tabs never erase a newer dinner or overwrite another decoration", () => {
  const { p, g, db } = kit(),
    idle = pocket(db, g);
  p.award(3);
  p.place(2, 32, 83);
  assert.ok(idle.place(0, 71, 79));
  const recent = pocket(db, g);
  assert.equal(recent.best, 3);
  assert.deepEqual(recent.view.decor[2], [32, 83]);
  assert.deepEqual(recent.view.decor[0], [71, 79]);
  const local = pocket(
    {
      getItem() {
        throw Error();
      },
      setItem() {
        throw Error();
      },
    },
    g,
  );
  local.award(3);
  local.refresh();
  assert.ok(local.temporary);
  assert.equal(local.best, 3);
  assert.ok(local.owned.includes(11));
});
test("every resident has a distinct sprite, grounded hint and valid order even with a single pet", () => {
  for (let i = 0; i < residents.length; i++) {
    assert.ok(residents[i].name);
    assert.ok(residents[i].hint);
    const seq = roll(4, () => 0);
    assert.equal(seq.length, 4);
    assert.ok(
      seq.every(
        (f, j) => f >= 0 && f < menu.length && (!j || seq[j - 1] !== f),
      ),
    );
  }
});

test("a previous First Light return is recognized at the pier before entering another dive", () => {
  const { db, g } = kit();
  db.setItem("lantern-divers/pilot-v1", JSON.stringify({ n: 1, l: 1 }));
  const q = pocket(db, g);
  assert.ok(q.owned.includes(7));
  assert.ok(q.toggle(7));
  assert.deepEqual(pocket(db, g).view.fish, [0, 1, 7]);
});
test("a stale undo cannot overwrite a different editor and a visit cannot overwrite a home tank", () => {
  const { db, g, p } = kit();
  const q = pocket(db, g);
  p.place(1, 37, 85);
  q.place(2, 26, 75);
  assert.equal(p.undo(), false);
  assert.deepEqual(p.view.decor[2], [26, 75]);
  const sample = guestOf(p.view, 1, p.owned);
  assert.equal(p.pin({ ...sample, light: 20 }), false);
  assert.equal(p.kept, null);
  assert.equal(p.view.guest, null);
});
