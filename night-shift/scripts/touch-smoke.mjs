// Real, independent touch contacts: steer, look and handle cancellation on phones and tablets.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
const base = process.env.BASE || "http://127.0.0.1:17931/",
  out = process.env.QA_OUTPUT;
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
  for (const [width, height, kind] of [
    [390, 844, "phone"],
    [768, 1024, "tablet"],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: Number(process.env.QA_DPR || 1),
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(28000);
    await p.goto(base);
    await p.tap("#solo");
    await p.waitForSelector("#stage canvas");
    const cdp = await p.context().newCDPSession(p);
    const touch = (type, ...touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const check = async () => {
      const layout = await p.evaluate(() => {
        const screen = document
          .querySelector("#stage canvas")
          .getBoundingClientRect();
        const controls = [
          "#menu",
          "#touchpad",
          "#fire",
          "#zoom",
          ".hud",
          "#tracker",
        ].map((id) => document.querySelector(id).getBoundingClientRect());
        return {
          fills: screen.width === innerWidth && screen.height === innerHeight,
          inside: controls.every(
            (r, i) =>
              r.left >= 0 &&
              r.right <= innerWidth + 0.5 &&
              r.top >= 0 &&
              r.bottom <= innerHeight + 0.5 &&
              (i >= 4 || Math.min(r.width, r.height) >= 44),
          ),
          separate: controls.every((a, i) =>
            controls
              .slice(i + 1)
              .every(
                (b) =>
                  a.top >= b.bottom ||
                  a.bottom <= b.top ||
                  a.right <= b.left ||
                  a.left >= b.right,
              ),
          ),
        };
      });
      assert.deepEqual(
        layout,
        { fills: true, inside: true, separate: true },
        `${kind}: ${JSON.stringify(layout)}`,
      );
    };
    await check();
    const r = await p.locator("#touchpad").boundingBox();
    const walk = { id: 1, x: r.x + r.width / 2, y: r.y + r.height / 2 };
    const look = { id: 2, x: width * 0.64, y: height * 0.48 };
    await touch("touchStart", walk);
    await touch("touchStart", walk, look);
    await touch(
      "touchMove",
      { ...walk, y: r.y + 4 },
      { ...look, x: width * 0.36 },
    );
    await p.waitForFunction(() =>
      document.getElementById("touchpad").classList.contains("sprinting"),
    );
    await touch("touchCancel");
    await p.waitForFunction(
      () =>
        !document.getElementById("touchpad").classList.contains("sprinting"),
    );
    assert.equal(await p.innerText("#darts"), "3");
    assert.equal(await p.evaluate(() => document.pointerLockElement), null);
    await p.tap("#zoom");
    assert.equal(await p.getAttribute("#zoom", "aria-pressed"), "true");
    await p.tap("#zoom");
    if (out) await p.screenshot({ path: `${out}/${kind}.png` });
    await p.setViewportSize({ width: height, height: width });
    await p.waitForTimeout(350);
    await check();
    await p.tap("#menu");
    await p.waitForSelector("#pause[open]");
    await p.tap("#resume");
    await p.waitForFunction(() => !document.querySelector("dialog").open);
    await p.tap("#menu");
    await p.tap("#quit");
    await p.waitForSelector("#lobby");
    assert.deepEqual(errors, []);
    console.log(
      kind,
      "portrait + landscape, multitouch, cancellation, zoom and menu passed",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
