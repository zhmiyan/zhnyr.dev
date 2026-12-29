// Use the same projected markers and controls as a player. No seeded saves or private game hooks.
import assert from "node:assert/strict";
import path from "node:path";
import { mkdir } from "node:fs/promises";
export async function clubCheck({ open, driver, errors, base, delay }) {
  const mode = process.env.CLUB,
    touch = mode === "touch",
    crew = mode === "crew";
  const snap = async (p, n) => {
    if (process.env.SHOTS) {
      await mkdir(process.env.SHOTS, { recursive: true });
      await p.screenshot({
        path: path.join(process.env.SHOTS, n + ".png"),
        timeout: 30000,
      });
    }
  };
  const host = await open(touch);
  host.setDefaultTimeout(17500);
  const tap = (p, sel) => p.locator(sel)[touch ? "tap" : "click"]();
  const flat = !!process.env.PAPER,
    renderer = flat ? "Illustrated" : "3D";
  const checkView = async (p) => {
    await p.locator("#hud").waitFor();
    assert.equal(
      await p.locator("#world canvas").getAttribute("aria-label"),
      renderer + " tram platform",
    );
  };
  if (!crew) host.on("websocket", () => errors.push("solo opened a socket"));
  await tap(host, "#pass-open");
  assert.ok(await host.locator("#club-go").isHidden());
  assert.match(
    await host.locator("#club-note").textContent(),
    /Rescue Biscuit/,
  );
  await tap(host, "#car-go");
  const finish = async (players, rescue) => {
    let chose = false,
      paid = false,
      won = false,
      seen = [];
    const end = Date.now() + 90000;
    try {
      while (Date.now() < end) {
        assert.deepEqual(errors, []);
        seen = await Promise.all(players.map((v) => v.see()));
        const both = (mode) => seen.every((f) => f.mode === mode);
        if (both("All aboard!")) {
          won = true;
          break;
        }
        assert.ok(
          !seen.some((f) => f.mode === "Shift over"),
          JSON.stringify(seen),
        );
        if (both("Keeper’s kit") && !chose) {
          await Promise.all(players.map((a) => a.stop()));
          if (rescue)
            assert.match(
              await host.locator("#pet-ticket").textContent(),
              /Biscuit is safe/,
            );
          await tap(host, "#shelf-tools");
          await tap(host, "#sweep");
          chose = true;
          continue;
        }
        if (both("Fare shop") && !paid) {
          await Promise.all(players.map((a) => a.stop()));
          await tap(host, "#leave-shop");
          paid = true;
          continue;
        }
        await Promise.all(players.map((a, i) => a.steer(seen[i], true)));
        await delay(55);
      }
    } finally {
      await Promise.all(players.map((a) => a.stop()));
    }
    assert.ok(won && chose && paid, JSON.stringify(seen));
  };
  await host.selectOption("#role", "bellguard");
  await tap(host, "#start");
  await checkView(host);
  await finish([await driver(host)], true);
  assert.match(
    await host.locator("#earned").textContent(),
    /Bring Biscuit aboard/,
  );
  await tap(host, "#club-next");
  assert.equal(await host.locator("#line").inputValue(), "apricot");
  await tap(host, "#club-drop");
  assert.ok(await host.locator("#job-stub").isHidden());
  await host.reload({ waitUntil: "domcontentloaded" });
  await tap(host, "#pass-open");
  await tap(host, "button[data-route=mothline]");
  assert.ok(await host.locator("#club-wear").isHidden());
  assert.equal(await host.locator("#car-windows button").count(), 12);
  if (touch) {
    await host.emulateMedia({ reducedMotion: "reduce" });
    for (const [width, height] of [
      [320, 640],
      [844, 390],
      [768, 1024],
      [390, 844],
    ]) {
      await host.setViewportSize({ width, height });
      await host.locator("#club-go").scrollIntoViewIfNeeded();
      assert.ok(
        await host.evaluate(() => {
          const d = document.querySelector("#pass"),
            b = document.querySelector("#club-go"),
            r = b.getBoundingClientRect();
          return (
            d.scrollWidth <= d.clientWidth + 1 &&
            b.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            )
          );
        }),
        `${width}: invitation reachable`,
      );
    }
  }
  await snap(host, "invite");
  await tap(host, "#club-go");
  assert.match(await host.locator("#job-label").textContent(), /Biscuit/);
  await host.selectOption("#role", "bellguard");
  const pages = [host];
  if (crew) {
    await tap(host, "#co-op");
    await tap(host, "#create");
    await host.locator("#launch").waitFor();
    const id = await host.locator("#depot").getAttribute("data-room");
    assert.ok(id);
    const guest = await open();
    pages.push(guest);
    await guest.selectOption("#role", "pip");
    await tap(guest, "#co-op");
    const listing = guest.locator(`[data-join="${id}"]`);
    assert.match(await listing.innerText(), /Biscuit/);
    await listing.click();
    await host.locator("#launch:enabled").click();
  } else await tap(host, "#start");
  for (const page of pages) {
    await checkView(page);
    await page.locator("#job-marker").waitFor();
    assert.match(
      await page.locator("#line-label").textContent(),
      /Biscuit 0\/3/,
    );
  }
  if (touch) {
    await snap(host, "portrait");
    await host.setViewportSize({ width: 844, height: 390 });
    await tap(host, "#pause");
    assert.match(await host.locator("#story").textContent(), /Biscuit/);
    await tap(host, "#resume");
    await tap(host, "#dash");
    await host.waitForFunction(
      () =>
        document.querySelector("#dash").disabled ||
        !document.querySelector("#dash").classList.contains("ready"),
    );
    await tap(host, "#swat");
    await tap(host, "#pause");
    await tap(host, "#restart");
    await checkView(host);
    assert.match(await host.locator("#job-marker").textContent(), /Walk/);
    await tap(host, "#pause");
    await tap(host, "#menu");
    await tap(host, "#service");
    assert.ok(await host.locator("#job-stub").isHidden());
    assert.deepEqual(errors, []);
    console.log(
      "Touch: rescue, job, four sizes, rotation, dash, swing, restart and ticket switch",
      errors,
    );
    return;
  }
  await snap(host, "platform");
  const players = await Promise.all(pages.map((p) => driver(p, false)));
  const roles = [];
  for (const [i, action] of ["Walk", "Swing", "Bring a note"].entries()) {
    const player = players[i % players.length],
      p = player.p;
    await p.bringToFront();
    await p.waitForFunction(
      (a) => document.querySelector("#job-marker").textContent.includes(a),
      action,
    );
    const until = Date.now() + 28000;
    let ok = false,
      last;
    try {
      while (Date.now() < until) {
        const v = await player.see();
        last = v;
        assert.equal(v.mode, "play", JSON.stringify(v));
        if (!v.clue?.includes(action)) {
          ok = true;
          break;
        }
        if (i < 2 || v.task.startsWith("Carry")) {
          v.task = "Carry";
          v.goal = v.job;
        }
        await player.steer(v, i > 0);
        await delay(40);
      }
    } finally {
      await player.stop();
    }
    assert.ok(ok, JSON.stringify(last));
    roles.push(`${(i % players.length) + 1}: ${action}`);
    for (const page of pages)
      await page.waitForFunction(
        (n) =>
          document
            .querySelector("#line-label")
            .textContent.includes(`Biscuit ${n}/3`),
        i + 1,
      );
  }
  await snap(host, "following");
  await finish(players, false);
  const points = [];
  for (const p of pages) {
    assert.match(
      await p.locator("#club-result").textContent(),
      /Baker’s dozen · 3\/3/,
    );
    assert.match(
      await p.locator("#club-equip").textContent(),
      /Wear Shortbread/,
    );
    await tap(p, "#club-equip");
    assert.equal(
      await p.locator("#club-equip").getAttribute("aria-pressed"),
      "true",
    );
    points.push(
      await p.evaluate(
        (crew) =>
          Number(
            localStorage.getItem(
              `afterbell:${crew ? "crew:" : ""}score:apricot`,
            ),
          ),
        crew,
      ),
    );
  }
  assert.ok(points[0] > 0 && points.every((n) => n === points[0]));
  await snap(host, "receipt");
  for (const p of pages) {
    await tap(p, "#menu");
    await p.reload({ waitUntil: "domcontentloaded" });
    await tap(p, "#pass-open");
    await tap(p, "[data-route=mothline]");
    assert.equal(
      await p.locator("#club-wear").getAttribute("aria-pressed"),
      "true",
    );
    assert.match(
      await p.locator("#club-count").textContent(),
      crew ? /Solo · 0\/12/ : /Solo · 1\/12/,
    );
    await tap(p, "#pass-mode");
    assert.match(
      await p.locator("#club-count").textContent(),
      crew ? /Crew · 1\/12/ : /Crew · 0\/12/,
    );
    if (p !== host)
      assert.ok(
        await p.locator("#club-go").isHidden(),
        "the guest keeps the reward without borrowing Biscuit",
      );
    await tap(p, "#pass-close");
  }
  await host.bringToFront();
  await tap(host, "#start");
  await checkView(host);
  assert.ok(await host.locator("#job-marker").isHidden());
  await host.keyboard.down("d");
  await delay(810);
  await snap(host, "shortbread");
  await host.keyboard.up("d");
  await tap(host, "#pause");
  await tap(host, "#menu");
  await tap(host, "#pass-open");
  assert.match(
    await host.locator("#club-wear").textContent(),
    /Remove Shortbread/,
    "the worn trail gets first focus even after another rescue",
  );
  await tap(host, "#club-wear");
  assert.equal(
    await host.locator("#club-wear").getAttribute("aria-pressed"),
    "false",
  );
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      base,
      mode,
      renderer,
      roles,
      points,
      restored: true,
      errors,
    }),
  );
}
