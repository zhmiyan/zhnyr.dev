import assert from "node:assert/strict";
import test from "node:test";
import { district as d, clear, lineOpen, dist, swim } from "../shared/world.js";
import { routeTo } from "../shared/navigation.js";
import { lantern } from "../shared/lantern.js";
import { subjects, illuminated, grade, darkroom } from "../shared/afterglow.js";
const [fish, cuttle, horse, dragon] = subjects;
const p = [1.9, -3.5, 2.6];
const me = { slot: 0, air: 100, pos: p, warp: 0 };
const state = () => ({
  id: "one",
  mode: "crew",
  phase: "dive",
  you: 0,
  crew: [{ ...me }, { slot: 1, pos: p }],
  now: 5000,
  beacon: { by: 1, until: 9100, at: p },
});
const wall = { ...d, solids: [{ at: [1.9, -3.5, 1], size: [1, 1, 1] }] };
test("a delivered beacon lights the nearest visible subject for the whole crew, never after expiry or through rock", () => {
  const s = state();
  assert.equal(illuminated(d, s, false), fish.id);
  s.you = 1;
  assert.equal(illuminated(d, s, false), fish.id);
  assert.equal(illuminated(wall, s, false), null);
  s.beacon.at = d.dock;
  assert.equal(illuminated(d, s, false), null);
  s.beacon.at = dragon.at;
  assert.equal(illuminated(d, s, false), null);
  assert.equal(illuminated(d, s, true), dragon.id);
  s.now = s.beacon.until;
  assert.equal(illuminated(d, s, true), null);
  s.beacon = null;
  assert.equal(illuminated(d, s, true), null);
});
test("a close, visible portrait earns a stamp; composition and a pulse add stars but a pin never does", () => {
  const pose = { x: 0, y: 0, z: 0.96 };
  const shot = (frame = pose, size = 0.4, light = fish.id) =>
    grade(d, fish, p, frame, size, light);
  assert.equal(shot(), 3);
  assert.equal(shot(pose, 0.4, horse.id), 2);
  assert.equal(shot({ ...pose, x: 0.6 }), 1);
  assert.equal(shot(pose, 0.2), 1);
  for (const patch of [{ x: 0.91 }, { y: -0.95 }, { z: 1.1 }, { x: NaN }])
    assert.equal(shot({ ...pose, ...patch }), 0);
  for (const fill of [2, 0.01]) assert.equal(shot(pose, fill), 0);
  assert.equal(grade(wall, fish, p, pose, 0.4, fish.id), 0);
  assert.equal(grade(d, fish, d.dock, pose, 0.4, fish.id), 0);
  assert.equal(grade(d, fish, fish.at, pose, 0.4, fish.id), 0);
  for (const a of subjects) assert.ok(clear(d, a.at));
});
test("photographers can reach a clear three-star viewpoint from all other sites and air pockets", () => {
  for (const a of subjects) {
    for (const start of [
      d.dock,
      ...subjects.filter((b) => b !== a).map((b) => b.at),
      ...d.pockets.map((q) => q.at),
    ]) {
      let pos = start;
      for (let i = 0; i < 300; i++) {
        const turn = routeTo(d, pos, { at: a.at, label: a.name });
        if (!turn.via && dist(pos, a.at) < 4.7) break;
        const [x, y, z] = turn.at.map((v, j) => v - pos[j]);
        const pitch = Math.atan2(y, Math.hypot(x, z));
        pos = swim(
          d,
          pos,
          {
            f: 0.78 * Math.cos(pitch),
            s: 0,
            v: 0.78 * Math.sin(pitch),
            yaw: Math.atan2(-x, -z),
          },
          0.05,
        );
      }
      const gap = dist(pos, a.at),
        light = illuminated(
          d,
          { ...state(), beacon: { at: pos, by: 0, until: 9100 } },
          true,
        );
      assert.ok(gap < 4.7 && lineOpen(d, pos, a.at), a.id);
      const fill = a.radius / (gap * Math.tan((31 * Math.PI) / 180));
      assert.equal(
        grade(d, a, pos, { x: 0, y: 0, z: 0.96 }, fill, light),
        3,
        a.name,
      );
    }
  }
});
function store() {
  const data = new Map();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    data,
  };
}
const jpeg = "data:image/jpeg;base64,/9j/AA==";
const snap = (a, stars = 2) => ({
  id: a.id,
  stars,
  image: jpeg,
  lit: stars === 3,
  crew: false,
  depth: 4.5,
});
test("three different photos reveal the fourth, whose portrait earns a persistent wake", () => {
  const db = store(),
    film = darkroom(db);
  assert.equal(film.next(), fish);
  assert.equal(film.keep(snap(dragon)), null);
  assert.equal(film.keep(snap(cuttle)), cuttle.id);
  film.keep(snap(fish, 1));
  film.keep(snap(cuttle, 3));
  assert.equal(film.rareUnlocked, false);
  assert.equal(film.complete, false);
  assert.equal(film.next(), horse);
  film.keep(snap(horse));
  assert.equal(film.rareUnlocked, true);
  assert.equal(film.next(), dragon);
  assert.equal(film.wake, false);
  film.keep(snap(dragon));
  assert.equal(film.complete, true);
  assert.equal(film.wake, true);
  const again = darkroom(db);
  assert.equal(again.next(), null);
  assert.equal(again.wake, true);
  again.wear(false);
  assert.equal(darkroom(db).wake, false);
});
test("the last scenic shot and retakes do not replace a better portrait, even with a stale tab", () => {
  const db = store(),
    a = darkroom(db),
    b = darkroom(db);
  a.keep(snap(fish, 3));
  b.keep(snap(horse));
  b.refresh();
  assert.equal(b.keep(snap(fish, 1)), "postcard");
  assert.equal(b.shots.get(fish.id).stars, 3);
  b.keep({ id: "postcard", image: jpeg, stars: 0, depth: 2 });
  const restored = darkroom(db);
  assert.equal(restored.shots.size, 3);
  assert.equal(restored.shots.get("postcard").depth, 2);
  assert.equal(restored.shots.get(fish.id).stars, 3);
  assert.equal(restored.shots.get(horse.id).name, horse.name);
});
test("bad photos cannot unlock anything and a full store still lets this tab play", () => {
  const db = store(),
    film = darkroom(db);
  film.keep(snap(fish));
  const key = [...db.data.keys()][0];
  for (const value of [
    "not json",
    JSON.stringify({ ...snap(fish), image: "https://example.invalid/a" }),
    JSON.stringify(snap(fish, 999)),
  ]) {
    db.setItem(key, value);
    assert.equal(darkroom(db).shots.size, 0);
  }
  db.setItem = () => {
    throw Error("quota");
  };
  const fresh = darkroom(db);
  fresh.keep(snap(fish));
  fresh.refresh();
  assert.equal(fresh.shots.size, 1);
  assert.equal(fresh.temporary, true);
});
test("photo pins compete fairly with field and song courses, never displacing emergencies or a request", () => {
  const guide = lantern(d, store()),
    s = state();
  s.beacon = null;
  guide.observe(s);
  assert.equal(guide.photoCourse(dragon.id), false);
  guide.sail("organ");
  assert.equal(guide.photoCourse(fish.id), true);
  assert.equal(guide.song.pin, null);
  assert.equal(guide.target(s).label, fish.name);
  s.quest = d.requests[0].id;
  s.carrier = null;
  s.beam = 1;
  assert.equal(guide.target(s).label, d.requests[0].item);
  s.quest = null;
  s.crew[0].air = 17;
  assert.equal(guide.target(s).air, true);
  s.crew[0].air = 98;
  s.beacon = { at: p, until: 9000, by: 0 };
  guide.observe(s);
  assert.equal(guide.lead, null);
  guide.sail("harp");
  assert.equal(guide.photo, null);
  guide.photoCourse(fish.id);
  guide.track("jelly");
  assert.equal(guide.photo, null);
  guide.photoCourse(cuttle.id);
  guide.observe(null);
  assert.equal(guide.photo, null);
});
