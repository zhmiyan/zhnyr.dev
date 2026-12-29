import assert from "node:assert/strict";
// Drive by the projected markers, never by an engine hook or injected progress.
export async function postCheck({
  newPage,
  launch,
  position,
  delay,
  snap,
  errors,
  base,
  paper,
}) {
  const touch = process.env.POST === "touch";
  const [p, c] = await newPage(touch ? 390 : 814, touch ? 844 : 546, touch);
  const click = (sel) => p.locator(sel)[touch ? "tap" : "click"]();
  const inspect = async () => {
    await click("#pass-open");
    assert.ok(await p.locator("#page-postbag").isVisible(), "postal chapter");
    await click("#page-postbag");
    assert.equal(await p.locator("[data-mail]").count(), 12);
    await click("[data-mail=cloudpost]");
  };
  await inspect();
  assert.match(await p.locator("#letter-view").innerText(), /bell/i);
  await snap(p, "closed");
  await click("#mail-go");
  await p.selectOption("#role", "wren");
  assert.equal(await p.locator("#line").inputValue(), "cloudpost");
  await launch(p, touch);
  assert.equal(await p.locator("#skill-name").textContent(), "Mark");
  assert.equal(await p.locator("#mail-marker").isVisible(), false);
  if (touch) {
    await click("#skill");
    await p.locator("#skill.returning").waitFor();
    await p.keyboard.down("d");
    await delay(380);
    await p.keyboard.up("d");
    await click("#skill");
    await p.waitForFunction(() => document.querySelector("#skill").disabled);
    await p.setViewportSize({ width: 844, height: 390 });
    await click("#pause");
    await click("#resume");
    await c.close();
    console.log("touch Mark, Return, rotation and resume", errors);
    assert.deepEqual(errors, []);
    return;
  }
  const held = new Set();
  async function key(k, v) {
    if (!!v === held.has(k)) return;
    if (v) {
      await p.keyboard.down(k);
      held.add(k);
    } else {
      await p.keyboard.up(k);
      held.delete(k);
    }
  }
  async function stop() {
    for (const k of [...held]) await key(k, false);
  }
  let phase = 0,
    last,
    paid = false;
  const end = Date.now() + 95000;
  while (Date.now() < end) {
    const v = await position(p);
    last = v;
    if (v.mode === "All aboard!") break;
    if (v.mode === "Keeper’s kit") {
      await stop();
      await click("#shelf-tools");
      await click("#sweep");
      await p.locator("#mail-marker").waitFor();
      phase = 1;
      await snap(p, "mail");
      continue;
    }
    if (v.mode === "Fare shop") {
      await stop();
      const balance = parseInt(await p.locator("#guide-copy").innerText(), 10);
      assert.ok(balance >= 6, "two extra fares");
      await click("#leave-shop");
      paid = true;
      continue;
    }
    assert.equal(v.mode, "play", JSON.stringify(v));
    const point = await p.evaluate(() => {
      const xy = (id) => {
        const b = document.getElementById(id).getBoundingClientRect();
        return [b.x + b.width / 2, b.bottom];
      };
      return {
        box: xy("box-marker"),
        letter: xy("mail-marker"),
        mail: document.getElementById("marks").dataset.mail,
      };
    });
    let aim = v.go,
      move = /Carry|Board|Dash now/.test(v.task),
      dash = /Dash now/.test(v.task);
    if (phase === 1 || phase === 2) {
      aim = phase === 1 ? point.box : point.letter;
      move = true;
      dash = false;
      if (phase === 1 && Math.hypot(aim[0] - v.me[0], aim[1] - v.me[1]) < 19) {
        await stop();
        // Re-read the projected feet after releasing the keys; a slow WebGL frame can overshoot the slot.
        await p.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(() => r())),
            ),
        );
        const here = await position(p);
        if (Math.hypot(aim[0] - here.me[0], aim[1] - here.me[1]) > 19) continue;
        await p.keyboard.press("e");
        await p.locator("#skill.returning").waitFor();
        phase = 2;
        continue;
      }
      if (phase === 2 && point.mail === "carried") {
        await stop();
        await p.keyboard.press("e");
        await p.waitForFunction(
          () => document.getElementById("marks").dataset.mail === "sent",
          undefined,
          { timeout: 4000 },
        );
        phase = 3;
        continue;
      }
    }
    const dx = aim[0] - v.me[0],
      dz = aim[1] - v.me[1];
    for (const [k, on] of [
      ["a", dx < -7],
      ["d", dx > 7],
      ["w", dz < -6],
      ["s", dz > 6],
    ])
      await key(k, move && on);
    await key("j", true);
    if (dash) await p.keyboard.press("Space");
    await delay(43);
  }
  await stop();
  assert.equal(last.mode, "All aboard!", JSON.stringify({ last, phase }));
  assert.equal(phase, 3);
  assert.ok(paid);
  assert.match(await p.locator("#earned").innerText(), /Post the blue letter/);
  const summary = await p.locator("#results").innerText();
  await click("#read-post");
  assert.match(await p.locator("#post-preview").innerText(), /Return address/i);
  await p.reload({ waitUntil: "domcontentloaded" });
  await inspect();
  assert.match(await p.locator("#letter-view").innerText(), /Return address/i);
  await snap(p, "postcard");
  assert.match(await p.locator("#mail-count").innerText(), /1\/12/);
  await click("#pass-mode");
  assert.match(await p.locator("#mail-count").innerText(), /0\/12/);
  assert.doesNotMatch(
    await p.locator("#letter-view").innerText(),
    /Return address/i,
  );
  console.log(
    JSON.stringify({
      base,
      renderer: paper ? "illustrated" : "3D",
      summary,
      mail: true,
      return: true,
      postcard: true,
      errors,
    }),
  );
  assert.deepEqual(errors, []);
  await c.close();
}
