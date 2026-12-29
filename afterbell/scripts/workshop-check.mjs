import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
// Drive both keepers through their own controls. Only the host chooses or buys gear.
export async function workshopCheck({ open, driver, errors, base, delay }) {
  const mode = process.env.WORKSHOP,
    crew = mode === "crew",
    touch = mode === "touch",
    ot = mode === "overtime",
    view = process.env.PAPER ? "Illustrated" : "3D";
  const host = await open(touch),
    pages = [host];
  host.setDefaultTimeout(20000);
  const tap = (p, sel) => p.locator(sel)[touch ? "tap" : "click"]();
  const snap = async (name, p = host) => {
    if (process.env.SHOTS) {
      await mkdir(process.env.SHOTS, { recursive: true });
      await p.screenshot({
        path: path.join(process.env.SHOTS, name + ".png"),
        timeout: 23000,
      });
    }
  };
  if (!crew) host.on("websocket", () => errors.push("unexpected solo socket"));
  assert.equal(await host.locator("#release").innerText(), "v1.7.0");
  if (touch) {
    await host.setViewportSize({ width: 390, height: 844 });
    await host.emulateMedia({ reducedMotion: "reduce" });
  }
  await tap(host, "#plan-open");
  await tap(host, "#pair-tab");
  assert.equal(await host.locator("[data-pair]").count(), 6);
  assert.match(await host.locator("#pair-tab").textContent(), /0\/6/);
  await tap(host, "[data-pair=orbit]");
  await tap(host, "[data-pair=slipstream]");
  await tap(host, "[data-pair=warm]");
  assert.match(await host.locator("#pin-count").textContent(), /Unpin/);
  await tap(host, "[data-pair=slipstream]");
  await snap("blueprints");
  if (!touch)
    assert.ok(
      await host.evaluate(() => {
        const pass = document.querySelector("#pass").getBoundingClientRect();
        return [...document.querySelectorAll("[data-pair]")].every((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.bottom < pass.bottom &&
            el.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            )
          );
        });
      }),
      "all six pairing cards fit on the laptop",
    );
  await tap(host, "#pass-close");
  await host.reload({ waitUntil: "domcontentloaded" });
  await tap(host, "#plan-open");
  assert.equal(await host.locator("[data-pin][aria-pressed=true]").count(), 2);
  await tap(host, "#pass-close");
  if (ot) await tap(host, "#overtime");
  await host.selectOption("#role", touch ? "echo" : "mica");
  assert.match(
    await host.locator("#role-hint").textContent(),
    touch ? /Double/ : /Sentry/,
  );
  if (crew) {
    await tap(host, "#co-op");
    await tap(host, "#create");
    await host.locator("#launch").waitFor();
    const room = await host.locator("#depot").getAttribute("data-room");
    assert.ok(room);
    const guest = await open();
    pages.push(guest);
    await guest.selectOption("#role", "echo");
    await guest.locator("#co-op").click();
    await guest.locator(`[data-join="${room}"]`).click();
    await host.locator("#launch:enabled").click();
  } else await tap(host, "#start");
  const pilots = await Promise.all(pages.map((p) => driver(p, false)));
  for (const p of pages) {
    await p.locator("#hud").waitFor({ timeout: 30000 });
    assert.equal(
      await p.locator("#world canvas").getAttribute("aria-label"),
      view + " tram platform",
    );
  }
  if (touch) {
    const cdp = await host.context().newCDPSession(host);
    const finger = async (id, sel) => {
      const b = await host.locator(sel).boundingBox();
      return { id, x: b.x + b.width / 2, y: b.y + b.height / 2 };
    };
    const a = await finger(1, "#stick"),
      b = await finger(2, "#skill");
    const send = (type, ...touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", a);
    await send("touchMove", { ...a, x: a.x + 28 });
    await send("touchStart", { ...a, x: a.x + 28 }, b);
    await host.locator("#skill.deployed").waitFor();
    await delay(350);
    await send("touchEnd");
  } else {
    await Promise.all(pages.map((p) => p.keyboard.press("e")));
    for (const p of pages) await p.locator("#skill.deployed").waitFor();
    await Promise.all(pages.map((p, i) => p.keyboard.down(i ? "d" : "a")));
    await delay(520);
    await Promise.all(pages.map((p, i) => p.keyboard.up(i ? "d" : "a")));
  }
  await snap("devices");
  if (!crew) {
    await tap(host, "#pause");
    await tap(host, "#resume");
  }
  let chose = false,
    paid = false,
    last,
    won = false;
  const end = Date.now() + 95000;
  try {
    while (Date.now() < end) {
      assert.deepEqual(errors, []);
      last = await Promise.all(pilots.map((a) => a.see()));
      const both = (t) => last.every((v) => v.mode === t);
      if (both(ot ? "One more stop?" : "All aboard!")) {
        won = true;
        break;
      }
      assert.ok(
        !last.some((v) => ["Time’s up", "Shift over"].includes(v.mode)),
        JSON.stringify(last),
      );
      if (both("Keeper’s kit") && !chose) {
        await Promise.all(pilots.map((a) => a.stop()));
        assert.equal(
          await host.locator("#shelf-picks").getAttribute("aria-pressed"),
          "true",
        );
        if (crew) {
          const g = pages[1];
          assert.ok(await g.locator("#shelf-picks").isHidden());
          await g.locator("#shelf-gizmos").click();
          assert.ok(await g.locator("#gyro").isDisabled());
        }
        await tap(host, "#shelf-gizmos");
        assert.equal(await host.locator("#tools .option:visible").count(), 4);
        await tap(host, "#shelf-picks");
        await tap(host, "#sweep");
        chose = true;
        continue;
      }
      if (both("Fare shop") && !paid) {
        await Promise.all(pilots.map((a) => a.stop()));
        await host.locator("#gyro.pair-ready").waitFor();
        assert.match(await host.locator("#gyro").innerText(), /Orbit/);
        if (touch) {
          await snap("shop-phone");
          await host.setViewportSize({ width: 844, height: 390 });
          await delay(200);
        }
        const area = await host.locator("#leave-shop").evaluate((el) => {
          const r = el.getBoundingClientRect();
          return [
            r.top,
            r.bottom,
            innerHeight,
            el.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            ),
          ];
        });
        assert.ok(
          area[0] >= 0 && area[1] <= area[2] && area[3],
          JSON.stringify(area),
        );
        await snap("pair");
        await tap(host, "#gyro");
        paid = true;
        await host.waitForFunction(
          () =>
            !document.querySelector("#hud").hidden ||
            document.querySelector("#gyro").textContent.includes("Owned"),
        );
        if (
          (await host.locator("#leave-shop").isVisible()) &&
          (await host.locator("#tools .option:enabled").count()) > 0
        )
          await tap(host, "#leave-shop");
        for (const p of pages) await p.locator("#hud").waitFor();
        await tap(host, "#pause");
        assert.match(
          await host.locator("#pair-receipt").textContent(),
          /Orbit/,
        );
        await tap(host, "#resume");
        continue;
      }
      await Promise.all(pilots.map((a, i) => a.steer(last[i], true)));
      await delay(49);
    }
  } finally {
    await Promise.all(pilots.map((a) => a.stop()));
  }
  assert.ok(won && paid && chose, JSON.stringify(last));
  const scores = [];
  for (const p of pages) {
    assert.match(await p.locator("#pair-receipt").textContent(), /Orbit/);
    scores.push(await p.locator(ot ? "#ot-total" : "#results").textContent());
  }
  if (crew) assert.equal(scores[0], scores[1]);
  if (ot) {
    await tap(host, "#ot-cruise");
    await host.locator("#hud").waitFor();
    await tap(host, "#pause");
    assert.match(await host.locator("#pair-receipt").textContent(), /Orbit/);
  }
  for (const p of pages) {
    await tap(p, "#menu");
    await p.reload({ waitUntil: "domcontentloaded" });
    await tap(p, "#plan-open");
    await tap(p, "#pair-tab");
    assert.match(await p.locator("#pair-tab").textContent(), /1\/6/);
    assert.match(
      await p.locator("[data-pair=orbit] em").textContent(),
      crew ? /○ Solo.*✓ Crew/ : /✓ Solo.*○ Crew/,
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      view,
      mode,
      base,
      scores,
      restored: pages.length,
      errors,
    }),
  );
}
