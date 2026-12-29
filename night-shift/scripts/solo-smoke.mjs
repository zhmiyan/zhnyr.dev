// Run with the same BASE and optional QA_OUTPUT as browser-smoke.mjs.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { PerspectiveCamera, Vector3 } from "three";
import { SHOP, byId } from "../core/shop.js";

const base = process.env.BASE || "http://127.0.0.1:17931/";
const out = process.env.QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: [
    "--enable-unsafe-swiftshader",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--disable-dev-shm-usage",
  ],
});
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      deviceScaleFactor: Number(process.env.QA_DPR || 1),
      viewport: touch
        ? { width: 360, height: 740 }
        : { width: 1280, height: 720 },
      isMobile: touch,
      hasTouch: touch,
      reducedMotion: touch ? "reduce" : "no-preference",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("websocket", () => errors.push("solo opened a socket"));
    page.setDefaultTimeout(22000);
    // Fix both starting disguises; aim through the rendered camera.
    await page.addInitScript(() => {
      // Control the local simulation clock, not the GPU or input events. A slow
      // screenshot on software WebGL should not run past a 1.5s ear animation.
      window.huntMs = 0;
      performance.now = () => window.huntMs;
      const random = Math.random;
      let draws = 0;
      Math.random = () => {
        if (!new Error().stack.includes("/room.js:")) return random();
        if (++draws === 2) Math.random = random;
        return 5.5 / 12;
      };
    });
    const click = (selector) =>
      touch ? page.tap(selector) : page.click(selector);
    const shoot = (x, y) =>
      touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const capture = (name) =>
      out &&
      page.screenshot({
        path: `${out}/${name}-${touch ? "phone" : "desktop"}.png`,
      });
    await page.goto(base);
    await page.waitForSelector("#solo");
    await capture("lobby");
    // Exercise the drag fallback while controls-smoke checks native mouse look.
    if (!touch)
      await page.evaluate(() => {
        document.getElementById("mouse-look").checked = false;
        document
          .getElementById("mouse-look")
          .dispatchEvent(new Event("change"));
      });
    await click("#solo");
    await page.waitForSelector("#stage canvas");
    await page.waitForFunction(() =>
      document.querySelector("#aisle").textContent.includes("Cold case"),
    );
    assert.equal(await page.innerText("#darts"), "3");
    assert.equal(await page.isVisible("#touchpad"), touch);
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.querySelector(".controls").getBoundingClientRect().bottom <=
            innerHeight + 1,
      ),
    );
    const r = await page.locator("#stage canvas").boundingBox();
    const camera = new PerspectiveCamera(66, r.width / r.height, 0.06, 35);
    camera.position.set(SHOP.spawn.x, SHOP.eye, SHOP.spawn.z);
    camera.rotation.set(-0.095, 0, 0, "YXZ");
    camera.updateMatrixWorld();
    const p = byId("B2");
    // Aim at the package on desktop and the exposed ear on touch.
    const pt = new Vector3(
      p.x + (touch ? 0.15 : 0),
      p.base + (touch ? p.h + 0.12 : p.h / 2),
      p.z,
    ).project(camera);
    await page.evaluate(() => {
      window.huntMs = 3350;
    });
    await page.waitForFunction(
      () => document.querySelector("#time").textContent === "57s",
    );
    await capture("peek");
    await shoot(
      r.x + (r.width * (1 + pt.x)) / 2,
      r.y + (r.height * (1 - pt.y)) / 2,
    );
    await page.waitForSelector("#result");
    assert.match(await page.innerText("#verdict"), /caught miso/i);
    assert.match(await page.innerText("#reveal"), /B2/);
    await capture("receipt");
    await click("#again");
    await page.waitForSelector("#stage canvas");
    await shoot(r.x + r.width / 2, r.y + r.height * 0.78);
    assert.equal(
      await page.innerText("#darts"),
      "3",
      "empty floor is not an item",
    );
    if (touch) await click("#zoom");
    else await page.keyboard.press("z");
    assert.equal(await page.getAttribute("#zoom", "aria-pressed"), "true");
    if (touch) await click("#zoom");
    else await page.keyboard.press("z");
    assert.equal(await page.getAttribute("#zoom", "aria-pressed"), "false");
    // The button changes right away; the world uses the new projection on its next draw.
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    const wrong = byId("B3");
    const miss = new Vector3(
      wrong.x,
      wrong.base + wrong.h / 2,
      wrong.z,
    ).project(camera);
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => {
        window.huntMs += 460;
      });
      await shoot(
        r.x + (r.width * (1 + miss.x)) / 2,
        r.y + (r.height * (1 - miss.y)) / 2,
      );
      assert.equal(
        await page.textContent("#darts"),
        String(2 - i),
        `wrong package ${i + 1}, ${touch ? "touch" : "mouse"}: ${await page.textContent("#stage-note")}`,
      );
    }
    await page.waitForSelector("#result");
    assert.match(await page.innerText("#verdict"), /out of darts/i);
    await click("#leave");
    await page.waitForSelector("#open-rooms");
    const best = await page.innerText("#best");
    assert.match(best, /\d+\.\d+s/);
    await page.reload();
    await page.waitForSelector("#best");
    assert.equal(await page.innerText("#best"), best);
    assert.deepEqual(errors, []);
    console.log({ base, touch, won: true, replayLoss: true, best, errors });
    await page.close();
  }
} finally {
  await browser.close();
}
