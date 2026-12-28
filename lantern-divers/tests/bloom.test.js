import test from "node:test";
import assert from "node:assert/strict";
import { district as d, dist, clear, lineOpen, swim } from "../shared/world.js";
import { lantern } from "../shared/lantern.js";
function memory() {
  const a = new Map();
  return { getItem: (k) => a.get(k) ?? null, setItem: (k, v) => a.set(k, v) };
}
function voyage(count = 1, world = d) {
  const crew = Array.from({ length: count }, (_, slot) => ({
    slot,
    pos: d.dock,
    warp: 0,
    air: 100,
  }));
  const db = crew.map(memory),
    views = db.map((store) => lantern(world, store));
  const s = {
    id: "reef",
    phase: "dive",
    mode: count > 1 ? "crew" : "solo",
    crew,
    you: 0,
    quest: null,
    carrier: null,
    chapterDone: true,
    now: 2000,
    beam: 3,
    beacon: null,
  };
  function step() {
    s.now += 100;
    return views.map((g, you) => g.observe({ ...s, you }));
  }
  function ping(by) {
    s.now += 2500;
    s.beacon = { at: [...crew[by].pos], by, until: s.now + 8000 };
    return step();
  }
  step();
  return { s, db, crew, views, g: views[0], step, ping };
}
test("each relay is a real clear-water journey. A delivered seed transforms a garden and survives a fresh tab", () => {
  const { s, g, crew, step, ping, db } = voyage();
  const p = crew[0],
    b = g.bloom;
  assert.ok(b, "reef gardens are missing");
  assert.equal(b.beds.length, 3);
  assert.equal(b.lights, false);
  assert.equal(b.wear(true), false);
  assert.ok(g.garden(s, b.next().id));
  for (const [i, a] of b.beds.entries()) {
    assert.ok(clear(d, a.at) && clear(d, a.source.at));
    assert.ok(dist(a.at, a.source.at) > 7);
    assert.ok(lineOpen(d, a.at, a.source.at, 0.38));
    assert.deepEqual(g.target(s).at, a.source.at);
    p.pos = a.source.at;
    assert.equal(b.action(s), "Gather");
    assert.equal(ping(0)[0].seed, a);
    assert.equal(b.courier, 0);
    assert.equal(b.cargo, a);
    s.now += 9000;
    step();
    assert.equal(b.cargo, a, "pollen lasts longer than the flash");
    assert.deepEqual(g.target(s).at, a.at);
    p.pos = a.at;
    assert.equal(step()[0].flower, a);
    assert.equal(b.cargo, null);
    assert.equal(b.opened.size, i + 1);
    assert.equal(step()[0].flower, undefined);
  }
  assert.ok(b.lights);
  assert.ok(b.wear(false));
  const again = lantern(d, db[0]);
  assert.equal(again.bloom.opened.size, 3);
  assert.ok(!again.bloom.lights);
  assert.ok(again.bloom.wear(true));
  assert.ok(lantern(d, db[0]).bloom.lights);
});
test("an actual nearby partner can take a seed and bank it for both, but distant pulses, stale packets and replay never grant a second discovery", () => {
  const {
    s,
    g,
    crew: [host, mate],
    views: [a, b],
    ping,
    step,
  } = voyage(2);
  const bed = g.bloom.beds[0];
  host.pos = bed.source.at;
  mate.pos = d.dock;
  g.garden(s, bed.id);
  b.garden({ ...s, you: 1 }, bed.id);
  ping(0);
  host.pos = [-9, -6, 2];
  ping(1);
  assert.equal(a.bloom.courier, 0);
  assert.equal(b.bloom.courier, 0);
  mate.pos = [-9, -6, 2.8];
  assert.equal(b.bloom.action({ ...s, you: 1 }), "Take pollen");
  const pass = ping(1);
  assert.equal(pass[0].handoff, 1);
  assert.equal(pass[1].handoff, 1);
  assert.equal(step()[1].handoff, undefined);
  host.pos = bed.at;
  step();
  assert.equal(a.bloom.opened.size, 0);
  mate.pos = bed.at;
  const result = step();
  assert.ok(result.every((v) => v.flower === bed));
  assert.equal(a.bloom.opened.size, 1);
  assert.equal(b.bloom.opened.size, 1);
  assert.equal(s.carrier, null);
  host.pos = bed.source.at;
  ping(0);
  host.pos = bed.at;
  const replay = step();
  assert.equal(a.bloom.opened.size, 1);
  assert.equal(replay[0].freshFlower, false);
});
test("recall, a missing carrier, changing boat, a new commission or a wall never teleport a seed", () => {
  const { s, g, crew, step, ping } = voyage(2);
  const site = g.bloom.beds[0];
  crew[0].pos = site.source.at;
  s.beacon = { by: 0, until: s.now, at: site.source.at };
  step();
  assert.equal(g.bloom.cargo, null);
  ping(0);
  crew[0].warp++;
  crew[0].pos = site.at;
  assert.ok(step()[0].lostSeed);
  assert.equal(g.bloom.opened.size, 0);
  crew[0].pos = site.source.at;
  ping(0);
  s.quest = d.requests[0].id;
  step();
  assert.equal(g.bloom.cargo, null);
  assert.equal(g.garden(s, site.id), false);
  s.quest = null;
  ping(0);
  s.crew = [crew[1]];
  g.observe({ ...s, you: 1 });
  assert.equal(g.bloom.cargo, null);
  s.crew = crew;
  ping(0);
  g.observe(null);
  assert.equal(g.bloom.cargo, null);
  const [x, y, z] = site.source.at;
  const v = voyage(1, {
    ...d,
    solids: [...d.solids, { at: [x, y, z + 1], size: [2, 2, 0.2] }],
  });
  v.crew[0].pos = [x, y, z + 2];
  v.ping(0);
  assert.equal(v.g.bloom.cargo, null);
});
test("meet a diver without losing a course: air outranks both, and arrival, departure and room change restore the previous route", () => {
  const {
    g,
    s,
    crew: [p, q],
    step,
  } = voyage(2);
  p.pos = [-1, -4, -2];
  q.pos = [8, -17.1, -17.1];
  g.track("ray");
  const prior = g.target(s);
  assert.equal(typeof g.meet, "function");
  assert.ok(!g.meet(s, 0));
  assert.ok(!g.meet(s, 7));
  assert.ok(g.meet(s, 1));
  assert.equal(g.buddy, 1);
  assert.equal(g.target(s).meet, 1);
  assert.ok(lineOpen(d, p.pos, g.target(s).at, 0.36));
  p.air = 11;
  step();
  assert.ok(g.target(s).urgent);
  p.air = 80;
  q.pos = [-1, -4, -3];
  step();
  assert.equal(g.buddy, null);
  assert.deepEqual(g.target(s), prior);
  q.pos = d.dock;
  g.meet(s, 1);
  s.crew = [p];
  step();
  assert.equal(g.buddy, null);
  assert.deepEqual(g.target(s), prior);
  s.crew = [p, q];
  g.meet(s, 1);
  g.observe(null);
  assert.equal(g.buddy, null);
});
test("an explicit new route cancels a manual air detour; real low air still wins", () => {
  const {
    g,
    s,
    crew: [p],
  } = voyage(2);
  p.pos = [0, -4, -2];
  for (const choose of [
    () => g.track("ray"),
    () => g.sail("organ"),
    () => g.photoCourse("puffer"),
    () => g.rescue(s, "saffron"),
    () => g.garden(s, "ember"),
  ]) {
    assert.ok(g.seekAir(s));
    choose();
    assert.ok(
      !g.target(s).air,
      "new course must not aim at the old air detour",
    );
    p.air = 9;
    choose();
    assert.equal(g.target(s).urgent, true);
    p.air = 100;
  }
});
test("all harvest sites and gardens can be reached from the mooring and each other, with proper turns", () => {
  const {
    g,
    s,
    crew: [p],
  } = voyage();
  const points = [
    d.dock,
    ...g.bloom.beds.map((l) => l.source.at),
    g.bloom.beds.at(-1).at,
  ];
  for (const pos of points)
    for (const b of g.bloom.beds) {
      p.pos = pos;
      assert.ok(g.garden(s, b.id));
      for (let i = 0; i < 350 && dist(p.pos, b.source.at) > 2.4; i++) {
        const tar = g.target(s),
          [x, y, z] = tar.at.map((n, j) => n - p.pos[j]),
          pitch = Math.atan2(y, Math.hypot(x, z));
        p.pos = swim(
          d,
          p.pos,
          {
            f: 0.78 * Math.cos(pitch),
            s: 0,
            v: 0.78 * Math.sin(pitch),
            yaw: Math.atan2(-x, -z),
          },
          0.05,
        );
      }
      assert.equal(g.bloom.action(s), "Gather", `${b.name} from ${pos}`);
    }
});

test("no unsolicited side trips in solo play and no false bloom after unpin", () => {
  const {
    g,
    s,
    crew: [p],
    ping,
    step,
  } = voyage();
  const a = g.bloom.beds[0];
  p.pos = a.source.at;
  ping(0);
  assert.equal(g.bloom.cargo, null);
  g.garden(s, a.id);
  ping(0);
  assert.equal(g.bloom.cargo, a);
  g.garden(s, null);
  p.pos = a.at;
  step();
  assert.equal(g.bloom.opened.size, 0);
});

import * as reef from "../shared/bloom.js";
import { Vector3, PerspectiveCamera } from "three";
test("a resting diver and the restored garden occupy separate parts of the frame; no forced orbit when turned away", () => {
  const p = [0, -11, 0],
    dir = [0, 0, -1],
    right = [1, 0, 0],
    bed = [0, -11, -1.6];
  assert.equal(typeof reef.viewGarden, "function");
  for (const aspect of [390 / 844, 844 / 390, 1.55]) {
    const shot = reef.viewGarden(p, dir, right, bed, aspect);
    const cam = new PerspectiveCamera(62, aspect, 0.08, 110);
    cam.position.fromArray(shot.eye);
    cam.lookAt(...shot.aim);
    cam.updateMatrixWorld();
    const diver = new Vector3(...p).project(cam),
      plant = new Vector3(...bed).project(cam);
    for (const point of [diver, plant])
      assert.ok(Math.abs(point.x) < 0.8 && Math.abs(point.y) < 0.6);
    assert.ok(diver.x < 0 && plant.x > 0 && (plant.x - diver.x) * aspect > 0.4);
  }
  assert.equal(reef.viewGarden(p, [0, 0, 1], right, bed, 1.5), null);
  assert.equal(reef.viewGarden(p, dir, right, [0, -11, -6], 1.5), null);
});
