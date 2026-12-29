import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
export async function hunt({
  CHECK,
  device,
  latest,
  wait,
  launch,
  slider,
  out,
  pause,
  capture,
}) {
  const mobile = CHECK === "hunt-touch",
    crew = CHECK === "hunt-crew";
  const p = mobile ? await device(390, 844, true) : await device(1280, 850);
  const use = (p, selector) => (mobile ? p.tap(selector) : p.click(selector));
  const state = (x = p) => latest.get(x);
  const ready = async (x = p) => {
    await x.waitForSelector("#launch:enabled");
    assert.equal(state(x).active, state(x).you);
  };
  async function card(button, name) {
    const ev = p.waitForEvent("download");
    await use(p, button);
    const download = await ev;
    const bytes = await readFile(await download.path());
    assert.equal(bytes.subarray(1, 4).toString(), "PNG");
    assert.ok(bytes.length > 50000);
    if (out) await download.saveAs(out + "/" + name + ".png");
    return bytes;
  }
  const deck = async () => {
    await use(p, "#hunt");
    assert.ok(await p.isVisible("#dock"), "Boss Hunt opens the dock");
    assert.equal(await p.locator("#monsters button").count(), 3);
  };
  await capture(p, "harbor");
  await deck();
  await p.locator("#monsters button").first().click();
  await capture(p, "dock");
  if (crew) {
    const g = await device(390, 844, true);
    await p.click("#hunt-party");
    await p.waitForSelector("#waiting");
    const id = state().id,
      join = g.locator(`button[data-table-id="${id}"]`);
    await g.bringToFront();
    await join.waitFor();
    assert.match(
      await join.evaluate((b) => b.parentElement.textContent),
      /Co-op/,
    );
    await join.tap();
    await g.waitForSelector("#waiting");
    assert.equal(state(g).id, id);
    assert.equal(state(g).layout, 9);
    await p.bringToFront();
    await p.click("#start");
    await ready();
    await slider(p, "power", 81);
    const before = state().turn;
    await g.bringToFront();
    await g.waitForSelector("#game");
    const board = await g.locator("#board").boundingBox();
    const pixels = () => p.locator("#marks").evaluate((c) => c.toDataURL());
    const old = await pixels();
    await g.touchscreen.tap(
      board.x + board.width * 0.2,
      board.y + board.height * 0.35,
    );
    await p.bringToFront();
    await wait(
      async () =>
        (await p.locator("#spot-message").count()) &&
        (await p.innerText("#spot-message")).includes("P2"),
      "touch spot on shooter",
    );
    await wait(async () => (await pixels()) !== old, "visible crew mark");
    assert.equal(await p.inputValue("#power"), "81");
    assert.equal(state().turn, before);
    await capture(p, "spotter");
    const sound = await p.locator("#sound").boundingBox();
    console.log("sound", sound.y + sound.height);
    assert.ok(sound.y + sound.height <= 850, "sound control in viewport");
    await launch(p, 0, 86);
    await p.waitForSelector("#spot-message", { state: "hidden" });
    await g.bringToFront();
    await ready(g);
    assert.equal(state(g).raid.hp, 5);
    assert.equal(state(g).raid.fizz, 1);
    await capture(g, "guest");
    await g.setViewportSize({ width: 844, height: 390 });
    await launch(g, -19, 86);
    await p.bringToFront();
    await ready();
    assert.equal(state().raid.fizz, 2);
    await p.click("#burst");
    await launch(p, 19, 86);
    for (const x of [p, g]) {
      await x.waitForSelector("#result");
      assert.deepEqual(state(x).winners, [0, 1]);
      assert.deepEqual(state(x).scores, [5, 2]);
      assert.ok(await x.isVisible("#trophy"));
      assert.match(await x.innerText("#best"), /1\/3/);
    }
    await capture(p, "shared");
    await p.click("#again");
    await g.tap("#again");
    await ready(g);
    assert.equal(state(g).layout, 10);
    assert.equal(state(g).raid.hp, 11);
    await p.click("#leave");
    await g.waitForSelector("#choose");
    await g.selectOption("#route", "0");
    await wait(() => state(g).layout === 0, "promoted host");
    await g.tap("#leave");
    await g.reload();
    await g.tap("#hunt");
    assert.ok(
      (await g.isVisible("#print-best")) ||
        (await g
          .locator("#monsters button")
          .first()
          .evaluate((b) => b.textContent.includes("3 flick"))),
    );
    console.log(
      "co-op: shared 5+2 win, both collections, rematch, new host and cleanup",
      id,
    );
    return;
  }
  await use(p, "#hunt-solo");
  await ready();
  assert.equal(state().raid.hp, 7);
  assert.ok(!(await p.isVisible("#hold")));
  if (CHECK === "hunt-metal")
    await p.waitForSelector("#board[data-renderer=three]");
  await pause(300);
  await capture(p, "claw");
  if (mobile) {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [667, 375],
      [820, 1180],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await pause(200);
      await capture(p, "phone-" + width);
      const r = await p.locator("#board").boundingBox();
      assert.ok(r.y >= 0 && r.y + r.height <= height + 1);
      const box = await p.locator("#launch").boundingBox();
      console.log(width, box.y + box.height);
      assert.ok(box.y + box.height <= height + 1, "whole flick button in view");
    }
    for (let i = 0; i < 3; i++) await launch(p, 0, 5);
    await p.waitForSelector("#result");
    assert.equal(state().raid.hearts, 0);
    assert.ok(!(await p.isVisible("#trophy")));
    await p.tap("#again");
    await ready();
    assert.equal(state().layout, 9);
    assert.equal(state().raid.hearts, 3);
    await launch(p, 0, 5);
    await ready();
    const r = await p.locator("#board").boundingBox();
    await p.touchscreen.tap(
      r.x + (r.width * 1.82) / 7.2,
      r.y + (r.height * 2.36) / 9,
    );
    assert.ok(Number(await p.inputValue("#angle")) < -16);
    await p.tap("#launch");
    await wait(() => state().raid.shots === 2, "tap hit");
    await ready();
    await p.tap("#mend");
    await launch(p, 19, 86);
    assert.equal(state().raid.hearts, 3);
    assert.equal(state().raid.fizz, 0);
    await launch(p, 0, 86);
    await launch(p, 19, 86);
    await p.waitForSelector("#result");
    assert.deepEqual(state().winners, [0]);
    console.log("touch: defeat, retry, tap target, Mend, win");
    return;
  }
  const routes = [
    [[0], [-19], [19, 86, "burst"]],
    [[18], [-18], [0, 86, "burst"], [19], [-19]],
    [
      [40, 100],
      [40, 100],
      [-19, 86, "burst"],
      [40, 100],
    ],
  ];
  let first;
  for (const [i, steps] of routes.entries()) {
    if (i > 0) {
      await p.click("#again");
      await ready();
    }
    assert.equal(state().layout, 9 + i);
    await pause(200);
    await capture(p, "arena-" + i);
    for (const [a, power = 86, skill] of steps) {
      await ready();
      if (skill) {
        await p.click("#" + skill);
        assert.equal(await p.getAttribute("#" + skill, "aria-pressed"), "true");
      }
      await launch(p, a, power);
    }
    const v = state();
    assert.equal(v.phase, "result", JSON.stringify(v.raid));
    assert.equal(v.raid.hp, 0);
    assert.deepEqual(v.winners, [0]);
    await p.waitForSelector("#result");
    await capture(p, "won-" + i);
    const bytes = await card("#trophy", "print-" + i);
    console.log(
      v.raid.id,
      v.raid.shots,
      "flicks",
      v.raid.banks,
      "banks",
      bytes.length,
      "bytes",
    );
    if (!i) {
      first = bytes;
      await p.click("#replay");
      await p.waitForFunction(() =>
        document.querySelector("#board-mode").textContent.includes("REPLAY"),
      );
      await p.click("#replay");
      assert.equal(state().turn, v.turn);
      if (CHECK === "hunt-metal") return;
    }
  }
  await p.click("#port");
  await p.waitForSelector("#dock");
  await capture(p, "collection");
  await p.click("#port-back");
  await p.selectOption("#foils", "4");
  await p.reload();
  await p.waitForSelector("#hunt");
  assert.equal(await p.inputValue("#foils"), "4");
  await deck();
  await p.locator("#monsters button").first().click();
  const reprint = await card("#print-best", "reprint");
  assert.ok(first.equals(reprint), "same earned card after reload");
  await p.click("#hunt-solo");
  await ready();
  assert.deepEqual(state().foils, [4]);
  await capture(p, "pearl");
  console.log("all cards, foil, byte identical reprint");
}
