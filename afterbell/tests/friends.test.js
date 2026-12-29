import { test } from "node:test";
import assert from "node:assert/strict";
import { records } from "../client/pass.js";
import { depart } from "../game/express.js";
const store = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
};
test("a 1.3 rescue unlocks the invite but not its reward; missing rescues stay locked", () => {
  const db = store();
  db.setItem("afterbell:pass:mothline", '["board","rescue","post"]');
  db.setItem("afterbell:best", "14.5");
  const book = records(db);
  assert.equal(book.invited("mothline"), true);
  assert.equal(book.invited("pier"), false);
  assert.equal(book.invited("constructor"), false);
  assert.equal(book.trail("mothline"), "");
  assert.equal(book.read("mothline", true).stamps.length, 0);
  assert.equal(book.read("mothline").best, 14.5);
});
test("only three marks and a boarding unlock a wearable color, separate crew completions, no borrowed rescue", () => {
  const db = store(),
    book = records(db),
    s = depart({ job: "mothline" });
  s.score = 1660;
  s.clock = 22;
  s.you = 2;
  s.job.marks = [2, 1, 2];
  s.phase = "lost";
  book.save(s);
  assert.equal(book.badge("mothline", true), false);
  s.phase = "won";
  s.job.marks.pop();
  book.save(s);
  assert.equal(book.trail("mothline"), "");
  s.job.marks.push(2);
  book.save(s);
  book.save(s);
  assert.ok(book.badge("mothline", true));
  assert.equal(book.badge("mothline"), false);
  assert.equal(book.invited("mothline"), false);
  assert.equal(book.trail("mothline"), "mothline");
  assert.equal(records(db).trail(), "mothline");
  book.trail("pier");
  assert.equal(book.trail(), "mothline");
  book.trail("");
  assert.equal(records(db).trail(), "");
});

test("invalid or unavailable storage never grants a walk-up reward or blocks an earned one", () => {
  const db = store();
  db.setItem("afterbell:trail", "constructor");
  db.setItem("afterbell:club:mothline", "true");
  const old = records(db);
  assert.equal(old.trail(), "");
  assert.equal(old.unlocked("mothline"), false);
  const b = records({
    getItem() {
      throw Error();
    },
    setItem() {
      throw Error();
    },
  });
  const s = depart({ job: "mothline" });
  s.phase = "won";
  s.clock = 25;
  s.score = 2222;
  s.job.marks = [0, 0, 0];
  b.save(s);
  assert.ok(b.badge("mothline"));
  assert.equal(b.trail("mothline"), "mothline");
});
test("a job helper moves to each matching sign then boards only if the trail is finished", async () => {
  const { partner } = await import("../client/paws.js");
  const s = depart({ job: "mothline" });
  assert.equal(partner(s).pet.name, "Biscuit");
  assert.equal(partner(s).point.x, 6);
  s.job.marks.push(0);
  assert.equal(partner(s).point.x, -6);
  s.phase = "boarding";
  assert.equal(partner(s), null);
  s.job.marks = [0, 0, 0];
  assert.equal(partner(s).mode, "riding");
  s.phase = "play";
  assert.equal(partner(s).mode, "following");
  assert.ok(partner(s).point.x < s.p.x);
});

test("footprints are short, spaced, expire on the game clock and do not bridge a Wren jump or a replay", async () => {
  const { tracks } = await import("../client/paws.js");
  const t = tracks(),
    s = depart({ line: "apricot" });
  assert.equal(t(s).length, 0);
  for (let i = 0; i < 60; i++) {
    s.clock += 0.03;
    s.p.x += 0.1;
    t(s);
  }
  assert.ok(t(s).length >= 3 && t(s).length <= 8);
  s.p.x = -4;
  assert.equal(t(s).length, 0);
  s.p.x = -3;
  assert.equal(t(s).length, 1);
  s.clock += 2;
  assert.equal(t(s).length, 0);
  s.p.x = 0;
  t(s);
  s.clock = 0;
  assert.equal(t(s).length, 0);
});

test("a host can pick a rescued cat across modes, but the badge counter is per mode", async () => {
  const { invitation } = await import("../client/club.js");
  const db = store(),
    b = records(db);
  assert.equal(invitation(b, "mothline", false).ready, false);
  db.setItem("afterbell:crew:pass:mothline", '["rescue"]');
  const invite = invitation(b, "mothline", false);
  assert.ok(invite.ready);
  assert.match(invite.route, /Walk.*Swing.*note/);
  assert.equal(invite.count, 0);
  db.setItem("afterbell:crew:club:mothline", "1");
  assert.equal(invitation(b, "mothline", true).count, 1);
  assert.equal(invitation(b, "mothline", false).count, 0);
});
