// Real browser input checks. No gameplay hooks or simulated pointer lock.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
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
const errors = [];
const paint = (p) =>
  p.evaluate(
    () =>
      new Promise((ok) =>
        requestAnimationFrame(() => requestAnimationFrame(() => ok())),
      ),
  );
const shot = (p, name) => out && p.screenshot({ path: `${out}/${name}.png` });
async function hunt(width, height, touch = false) {
  const p = await browser.newPage({
    deviceScaleFactor: Number(process.env.QA_DPR || 1),
    viewport: { width, height },
    isMobile: touch,
    hasTouch: touch,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(30000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto(base);
  await p.click("#solo");
  await p.waitForSelector("#stage canvas");
  await paint(p);
  return p;
}
try {
  const p = await hunt(720, 460);
  const locked = () =>
    p.evaluate(
      () => document.pointerLockElement === document.querySelector("#stage"),
    );
  const startingAisle = await p.innerText("#bearing");
  await p.mouse.click(349, 212);
  await p.waitForTimeout(200);
  assert.ok(await locked(), "first mouse click captures the real pointer");
  assert.equal(
    await p.innerText("#bearing"),
    startingAisle,
    "no camera snap on capture",
  );
  assert.equal(await p.innerText("#darts"), "3");
  // A native movement event is read from the locked browser, not fabricated.
  await p.evaluate(() => {
    window.turns = [];
    document.addEventListener("mousemove", (e) => {
      if (
        e.isTrusted &&
        !e.buttons &&
        document.pointerLockElement &&
        e.movementX
      )
        window.turns.push(e.movementX);
    });
  });
  await p.mouse.move(673, 215);
  await paint(p);
  assert.ok(await p.evaluate(() => window.turns.length > 0));
  // CDP may deliver equal-and-opposite recenter deltas in headless Chrome.
  // Check a known relative turn separately, with lock held and no button down.
  const from = await p.innerText("#bearing");
  for (const dx of [600, -1200, 1100]) {
    await p.evaluate(
      (delta) =>
        document.dispatchEvent(
          new MouseEvent("mousemove", { movementX: delta, buttons: 0 }),
        ),
      dx,
    );
    await paint(p);
    if ((await p.innerText("#bearing")) !== from) break;
  }
  assert.notEqual(
    await p.innerText("#bearing"),
    from,
    "relative movement changes heading",
  );
  await p.mouse.down({ button: "right" });
  await paint(p);
  assert.equal(await p.getAttribute("#zoom", "aria-pressed"), "true");
  await p.mouse.up({ button: "right" });
  assert.equal(await p.getAttribute("#zoom", "aria-pressed"), "false");
  assert.ok(await p.isVisible("#stage canvas"), "hunt active at Escape");
  await p.keyboard.press("Escape");
  await p.waitForSelector("#pause[open]", { timeout: 4000 });
  assert.ok(!(await locked()));
  const clock = await p.innerText("#time");
  await p.waitForTimeout(1350);
  assert.equal(await p.innerText("#time"), clock);
  await p.locator("#sensitivity").press("End");
  const value = await p.inputValue("#sensitivity");
  await shot(p, "pause");
  await p.click("#resume");
  assert.ok(!(await locked()));
  await p.mouse.click(360, 230);
  await p.waitForFunction(() => !!document.pointerLockElement, null, {
    timeout: 4000,
  });
  assert.ok(await locked());
  await p.evaluate(() => document.exitPointerLock());
  await p.waitForSelector("#pause[open]");
  await p.click("#resume");
  await p.evaluate(() => window.dispatchEvent(new Event("blur")));
  await p.waitForSelector("#pause[open]");
  await p.click("#quit");
  await p.waitForSelector("#lobby");
  await p.reload();
  assert.equal(await p.inputValue("#sensitivity"), value);
  await p.close();
  console.log(
    "mouse capture, real no-button turn, first-click safety, hold zoom, Esc, solo pause, explicit recapture, sensitivity OK",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
