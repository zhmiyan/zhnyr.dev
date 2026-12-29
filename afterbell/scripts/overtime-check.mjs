// Operate the public client through actual browser controls. No inventory seeding or direct state reads.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
export async function overtimeCheck({ open, driver, errors, base, delay }) {
  const mode = process.env.OT,
    touch = mode === "touch",
    crew = ["crew", "handoff"].includes(mode),
    full = mode === "full",
    loss = mode === "loss";
  const host = await open(touch),
    pages = [host],
    view = process.env.PAPER ? "Illustrated" : "3D";
  host.setDefaultTimeout(22000);
  const tap = (p, sel) => p.locator(sel)[touch ? "tap" : "click"]();
  async function snap(name, p = host) {
    if (!process.env.SHOTS) return;
    await mkdir(process.env.SHOTS, { recursive: true });
    await p.screenshot({
      path: path.join(process.env.SHOTS, name + ".png"),
      timeout: 25000,
    });
  }
  if (!crew) host.on("websocket", () => errors.push("unexpected socket"));
  if (touch) {
    await host.setViewportSize({ width: 390, height: 844 });
    await host.emulateMedia({ reducedMotion: "reduce" });
  }
  await tap(host, "#overtime");
  assert.match(await host.locator("#ot-depart").innerText(), /Mothline.*23s/);
  assert.ok(await host.locator("#rule").isHidden());
  await host.selectOption("#role", "bellguard");
  await snap("ticket");
  if (crew) {
    await tap(host, "#co-op");
    await tap(host, "#create");
    await host.locator("#launch").waitFor();
    const id = await host.locator("#depot").getAttribute("data-room");
    assert.ok(id);
    const guest = await open();
    guest.setDefaultTimeout(18000);
    pages.push(guest);
    await guest.selectOption("#role", "fern");
    await guest.locator("#co-op").click();
    const room = guest.locator(`[data-join="${id}"]`);
    assert.match(await room.innerText(), /Overtime/);
    await room.click();
    await host.locator("#launch:enabled").click();
  } else await tap(host, "#start");
  const pilots = await Promise.all(pages.map((p) => driver(p, false))),
    log = [];
  const readMoney = async (p) =>
    Number((await p.locator("#ot-total").textContent()).replace(/[^0-9]/g, ""));
  async function reachable(id) {
    const where = await host.locator(id).evaluate((el) => {
      const r = el.getBoundingClientRect();
      return {
        w: innerWidth,
        h: innerHeight,
        bottom: r.bottom,
        top: r.top,
        hit: el.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        ),
      };
    });
    assert.ok(
      where.hit && where.bottom <= where.h && where.top >= 0,
      id + JSON.stringify(where),
    );
  }
  const n = full ? 6 : mode === "dare" || mode === "crew" ? 2 : 1;
  for (let i = 0; i < n; i++) {
    for (const p of pages) {
      await p.locator("#hud").waitFor();
      assert.equal(
        await p.locator("#world canvas").getAttribute("aria-label"),
        view + " tram platform",
      );
      await p.waitForFunction(
        (n) =>
          document
            .getElementById("line-label")
            .textContent.includes(`OT ${n}/6`),
        i + 1,
      );
    }
    const line = await host.locator("#line-label").textContent();
    assert.deepEqual(errors, []);
    if (!i) {
      await host.locator("#hourglass").waitFor();
      await snap("shift");
      if (touch) {
        await tap(host, "#pause");
        await host.setViewportSize({ width: 844, height: 390 });
        await tap(host, "#resume");
      }
      const end = Date.now() + 17500,
        actor = pilots.at(-1);
      let taken = false;
      try {
        while (Date.now() < end) {
          const v = await actor.see();
          if (!v.sand) {
            taken = true;
            break;
          }
          await actor.steer({ ...v, goal: v.sand, task: "Carry" }, true);
          await delay(40);
        }
      } finally {
        await actor.stop();
      }
      assert.ok(taken);
      for (const p of pages) {
        await p.locator("#hourglass").waitFor({ state: "hidden" });
        assert.match(await p.locator("#score").innerText(), /250/);
      }
    }
    let won = false,
      kit = false,
      shop = false,
      last;
    const end = Date.now() + 95000;
    try {
      while (Date.now() < end) {
        assert.deepEqual(errors, []);
        last = await Promise.all(pilots.map((a) => a.see()));
        const all = (mode) => last.every((x) => x.mode === mode);
        if (all("One more stop?") || all("Clocked out!")) {
          won = true;
          break;
        }
        assert.ok(
          !last.some((v) => /Time’s up|Shift over/.test(v.mode)),
          JSON.stringify(last),
        );
        if (all("Keeper’s kit") && !kit) {
          await Promise.all(pilots.map((a) => a.stop()));
          await tap(
            host,
            [
              "#shelf-tools",
              "#shelf-kit",
              "#shelf-tools",
              "#shelf-charms",
              "#shelf-tools",
              "#shelf-kit",
            ][i],
          );
          await tap(
            host,
            ["#stride", "#lining", "#boots", "#milk", "#sweep", "#ward"][i],
          );
          kit = true;
          continue;
        }
        if (all("Fare shop") && !shop) {
          await Promise.all(pilots.map((a) => a.stop()));
          await tap(host, "#leave-shop");
          shop = true;
          continue;
        }
        await Promise.all(pilots.map((a, j) => a.steer(last[j], true)));
        await delay(49);
      }
    } finally {
      await Promise.all(pilots.map((a) => a.stop()));
    }
    assert.ok(won && kit && shop, JSON.stringify(last));
    const points = await readMoney(host);
    assert.ok(points > (log.at(-1)?.points ?? 0));
    log.push({ line, points });
    if (i === 5) break;
    await host.locator("#ot-bank").waitFor();
    if (!i) await snap("choice");
    for (const p of pages) {
      assert.equal(await readMoney(p), points);
      assert.equal(
        await p.evaluate(() => localStorage.getItem("afterbell:best")),
        null,
      );
      assert.equal(
        await p.locator("#ot-dare-name").textContent(),
        await host.locator("#ot-dare-name").textContent(),
      );
    }
    if (touch) {
      for (const [width, height] of [
        [844, 390],
        [390, 844],
        [320, 640],
      ]) {
        await host.setViewportSize({ width, height });
        await delay(150);
        for (const sel of ["#ot-bank", "#ot-cruise", "#ot-dare"])
          await reachable(sel);
        await snap("choice-" + width);
      }
    }
    if (crew) {
      const guest = pages[1];
      const choice = i + 1 === n ? "bank" : "dare";
      await tap(guest, "#ot-" + choice);
      await host.locator("#votes-" + choice).waitFor();
      assert.match(await host.locator("#votes-" + choice).textContent(), /K2/);
      await snap("signal" + i);
      if (mode === "handoff") {
        await tap(host, "#menu");
        await guest.waitForFunction(() =>
          document.getElementById("ot-cash").textContent.startsWith("Bank "),
        );
        await tap(guest, "#ot-bank");
        pages.shift();
        break;
      }
    }
    if (loss) {
      await tap(host, "#ot-dare");
      await host.locator("#hud").waitFor();
      await host
        .locator("#ot-board[data-state=lost]")
        .waitFor({ timeout: 47000 });
      assert.ok(await host.locator("#ot-picks").isHidden());
      assert.equal(
        await host.evaluate(() => localStorage.getItem("afterbell:overtime")),
        null,
      );
      assert.equal(
        await host.evaluate(() => localStorage.getItem("afterbell:paint")),
        null,
      );
      await snap("loss");
      await tap(host, "#restart");
      await host.locator("#hourglass").waitFor();
      assert.match(await host.locator("#line-label").textContent(), /OT 1\/6/);
      console.log("Loss: no bank, fresh restart", log, errors);
      assert.deepEqual(errors, []);
      return;
    }
    if (i + 1 === n) await tap(host, "#ot-bank");
    else await tap(host, full ? "#ot-cruise" : "#ot-dare");
  }
  const reward = full ? "daybreak" : "brass";
  for (const p of pages) {
    await p.locator("#ot-board[data-state=banked]").waitFor();
    assert.equal(await readMoney(p), log.at(-1).points);
    assert.ok(await p.locator("#ot-picks").isHidden());
    await tap(p, "#ot-paint");
    assert.equal(
      await p.locator("#ot-paint").getAttribute("aria-pressed"),
      "true",
    );
    await snap("banked", p);
  }
  for (const p of pages) {
    await tap(p, "#menu");
    await p.reload({ waitUntil: "domcontentloaded" });
    await tap(p, "#pass-open");
    await tap(p, "#page-garage");
    if (crew) {
      assert.ok(await p.locator("#ot-last").isHidden());
      await tap(p, "#pass-mode");
    }
    await tap(p, "#ot-summary");
    assert.equal(await p.locator("#ot-log li").count(), n);
    assert.equal(
      await p.locator(`[data-paint=${reward}]`).getAttribute("aria-pressed"),
      "true",
    );
    const best = await p.locator("#ot-record").innerText();
    assert.ok(best.includes(log.at(-1).points.toLocaleString("en-US")));
    await tap(p, "#pass-mode");
    assert.ok(await p.locator("#ot-last").isHidden());
  }
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      mode,
      base,
      view,
      log,
      reward,
      restored: pages.length,
      errors,
    }),
  );
}
