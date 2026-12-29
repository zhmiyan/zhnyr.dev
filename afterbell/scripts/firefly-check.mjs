// Pilot only by the visible controls and projected signs. Never inject lamps, stamps or scores.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
export async function festival({ open, driver, errors, base, delay }) {
  const mode = process.env.GLOW,
    crew = mode === "crew",
    tour = mode === "express",
    touch = mode === "touch",
    view = process.env.PAPER ? "Illustrated" : "3D";
  const host = await open(touch),
    pages = [host];
  host.setDefaultTimeout(30000);
  const click = (sel) => host.locator(sel)[touch ? "tap" : "click"]();
  const snap = async (name) => {
    if (!process.env.SHOTS) return;
    await mkdir(process.env.SHOTS, { recursive: true });
    await host.screenshot({
      path: path.join(process.env.SHOTS, name + ".png"),
      timeout: 25000,
    });
  };
  if (!crew) host.on("websocket", () => errors.push("solo socket"));
  assert.equal(await host.locator("#release").innerText(), "v1.7.0");
  if (tour) {
    await click("#service");
    assert.equal(await host.locator("#tour").inputValue(), "firefly");
    assert.match(await host.locator("#story").innerText(), /Honeydew/);
  } else
    await host.selectOption("#line", mode === "grove" ? "grove" : "lilypond");
  await host.selectOption("#role", "fern");
  assert.match(await host.locator("#role-hint").innerText(), /Foxfire/);
  if (touch) {
    await host.setViewportSize({ width: 390, height: 844 });
    await host.emulateMedia({ reducedMotion: "reduce" });
    await click("#pass-open");
    assert.equal(await host.locator("#car-windows button").count(), 12);
    await click("[data-route=grove]");
    assert.match(await host.locator("#club-note").innerText(), /Clover/);
    await click("#page-postbag");
    await click("[data-mail=lilypond]");
    assert.match(await host.locator("#mail-count").innerText(), /0\/12/);
    await click("#mail-go");
  }
  if (crew) {
    await click("#co-op");
    await click("#create");
    await host.locator("#launch").waitFor();
    const id = await host.locator("#depot").getAttribute("data-room");
    assert.ok(id);
    const guest = await open();
    pages.push(guest);
    await guest.selectOption("#role", "bellguard");
    await guest.locator("#co-op").click();
    const room = guest.locator(`[data-join="${id}"]`);
    assert.match(await room.innerText(), /Lilypond/);
    await room.click();
    await click("#launch:enabled");
  } else await click("#start");
  const pilots = await Promise.all(
    pages.map((p, i) => driver(p, !crew && i === 0)),
  );
  const summary = [];
  for (const [index, line] of (tour
    ? ["pier", "lilypond", "grove"]
    : [mode === "grove" ? "grove" : "lilypond"]
  ).entries()) {
    if (index) await click("#next");
    for (const p of pages) {
      await p.locator("#lamp-a").waitFor({ timeout: 35000 });
      assert.equal(
        await p.locator("#world canvas").getAttribute("aria-label"),
        view + " tram platform",
      );
      assert.match(await p.locator("#lamp-b").textContent(), /Light/);
    }
    if (touch) {
      const cdp = await host.context().newCDPSession(host);
      const point = async (id, sel) => {
        const r = await host.locator(sel).boundingBox();
        return { id, x: r.x + r.width / 2, y: r.y + r.height / 2 };
      };
      const stick = await point(1, "#stick"),
        fire = await point(2, "#skill");
      const send = (type, ...touchPoints) =>
        cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      await send("touchStart", stick);
      await send("touchMove", { ...stick, x: stick.x + 29 });
      await send("touchStart", { ...stick, x: stick.x + 29 }, fire);
      await host.locator("#skill.glowing").waitFor();
      await send("touchEnd");
      await snap("portrait");
      await host.setViewportSize({ width: 844, height: 390 });
      await click("#pause");
      assert.match(await host.locator("#light-slip").textContent(), /4s/);
      await click("#resume");
      await click("#dash");
      await click("#pause");
      await click("#restart");
      await host.locator("#lamp-a").waitFor();
      assert.equal(
        await host.locator("#marks").getAttribute("data-lights"),
        "ready",
      );
      await click("#pause");
      await click("#menu");
      assert.deepEqual(errors, []);
      console.log(
        "touch: 12 cats and letters, Foxfire with stick held, rotation, restart",
        errors,
      );
      return;
    }
    await host.keyboard.press("e");
    await host.locator("#skill.glowing").waitFor();
    await snap(line);
    let last,
      won = false,
      linked = false,
      shop = false,
      kit = false,
      racing = false;
    const end = Date.now() + 122000;
    try {
      while (Date.now() < end) {
        assert.deepEqual(errors, []);
        last = await Promise.all(pilots.map((a) => a.see()));
        const both = (v) => last.every((x) => x.mode === v);
        if (both("All aboard!")) {
          won = true;
          break;
        }
        assert.ok(
          !last.some((v) => v.mode === "Shift over"),
          JSON.stringify(last),
        );
        if (both("Keeper’s kit") && !kit) {
          await Promise.all(pilots.map((a) => a.stop()));
          assert.ok(linked);
          await click(index === 1 ? "#shelf-kit" : "#shelf-tools");
          await click(["#stride", "#lining", "#sweep"][index]);
          kit = true;
          continue;
        }
        if (both("Fare shop") && !shop) {
          await Promise.all(pilots.map((a) => a.stop()));
          assert.ok(
            parseInt(await host.locator("#guide-copy").innerText(), 10) >= 6,
          );
          await click("#leave-shop");
          shop = true;
          continue;
        }
        if (!linked && last.every((v) => v.lights === "linked")) {
          await Promise.all(pilots.map((a) => a.stop()));
          linked = true;
          if (!crew) assert.ok(racing, "a solo player crosses in two steps");
          if (!index)
            assert.ok(
              parseInt(await host.locator("#fares").textContent(), 10) >= 2,
            );
          await snap(line + "-lit");
          continue;
        }
        if (!linked) {
          for (const [i, v] of last.entries()) {
            if (v.mode !== "play") continue;
            if (v.lights === "racing") racing = true;
            v.goal = crew ? (i ? v.b : v.a) : v.first ? v.b : v.a;
            v.task = "Carry";
          }
        }
        await Promise.all(pilots.map((a, i) => a.steer(last[i], true)));
        await delay(40);
      }
    } finally {
      await Promise.all(pilots.map((a) => a.stop()));
    }
    assert.ok(won && linked && kit && shop, JSON.stringify(last));
    const points = [];
    for (const p of pages) {
      assert.match(
        await p.locator("#earned").textContent(),
        /Link both lanterns/,
      );
      assert.match(await p.locator("#light-slip").innerText(), /linked/);
      const saved = await p.evaluate(
        ({ line, crew }) => {
          const prefix = crew ? "afterbell:crew:" : "afterbell:",
            other = crew ? "afterbell:" : "afterbell:crew:";
          return {
            score: Number(localStorage.getItem(prefix + "score:" + line)),
            marks: JSON.parse(localStorage.getItem(prefix + "pass:" + line)),
            other: localStorage.getItem(other + "pass:" + line),
          };
        },
        { line, crew },
      );
      assert.ok(saved.marks.includes("light"));
      assert.equal(saved.other, null);
      points.push(saved.score);
    }
    if (!tour) assert.ok(points[0] > 0 && points.every((n) => n === points[0]));
    else
      assert.match(
        await host.locator("#stub-total").textContent(),
        new RegExp(`${index + 1}/3 links`),
      );
    summary.push({
      line,
      points,
      result: await host.locator("#results").textContent(),
      stamps: await host.locator("#earned").textContent(),
    });
  }
  if (tour) {
    await snap("receipt");
    for (const id of ["#menu", "#apply-paint"])
      assert.ok(
        await host.locator(id).evaluate((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.top >= 0 &&
            r.bottom <= innerHeight &&
            el.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            )
          );
        }),
        id + " must be reachable on the final ticket at 910×610",
      );
    console.log(await host.locator("#stub-total").textContent());
    await click("#apply-paint");
    assert.match(
      await host.locator("#apply-paint").textContent(),
      /Honeydew equipped/,
    );
  }
  for (const p of pages) {
    await p.locator("#menu").click();
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.locator("#pass-open").click();
    if (tour) {
      await p.locator("#page-garage").click();
      assert.equal(
        await p.locator("[data-paint=firefly]").getAttribute("aria-pressed"),
        "true",
      );
      assert.equal(await p.locator("[data-last=firefly] li").count(), 3);
    }
    await p.locator("#page-ledger").click();
    if (crew) await p.locator("#pass-mode").click();
    for (const { line } of summary)
      assert.match(
        await p.locator(`[data-line="${line}"]`).innerText(),
        /✓ Link both lanterns/,
      );
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ base, mode, view, summary, errors }));
}
