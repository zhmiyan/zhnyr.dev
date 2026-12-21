// Desktop look, capture hygiene and the touch/denial fallbacks, exercised against the actual game.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const url = process.env.BASE || "http://127.0.0.1:17951/";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const errors = [],
  delay = (ms) => new Promise((r) => setTimeout(r, ms));
async function game({ touch = false, denied = false } = {}) {
  const c = await b.newContext({
    viewport: touch ? { width: 844, height: 390 } : { width: 960, height: 620 },
    isMobile: touch,
    hasTouch: touch,
  });
  if (denied)
    await c.addInitScript(() => {
      Element.prototype.requestPointerLock = function () {
        return Promise.reject(
          new DOMException("Unavailable for this test", "NotAllowedError"),
        );
      };
    });
  const p = await c.newPage();
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => errors.push(e.message));
  let s = null;
  p.on("websocket", (w) =>
    w.on("framereceived", (f) => {
      const m = JSON.parse(f.payload.toString());
      if (m.phase) s = m;
      else if (m.type === "motion" && s) s = { ...s, crew: m.crew };
    }),
  );
  await p.goto(url, { waitUntil: "domcontentloaded" });
  await p.locator("#solo").click();
  await p.locator("body.dive canvas").waitFor({ state: "visible" });
  assert.ok(
    await p.evaluate(() => document.pointerLockElement == null),
    "entering a dive must not capture the cursor",
  );
  const at = await p.locator("#stage").boundingBox();
  return {
    p,
    c,
    x: Math.round(at.x + at.width * 0.47),
    y: Math.round(at.y + at.height * 0.49),
    state: () => s,
    yaw: () => s.crew.find((d) => d.slot === s.you).yaw,
  };
}
async function until(fn, why, ms = 4200) {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (await fn()) return;
    await delay(45);
  }
  throw Error(why);
}
const locked = (p) =>
  p.evaluate(
    () => document.pointerLockElement === document.getElementById("stage"),
  );
const unlocked = (p) => p.evaluate(() => document.pointerLockElement == null);
try {
  const { p, c, x, y, state, yaw } = await game();
  await p.locator("#face").click();
  assert.ok(await unlocked(p), "HUD clicks must not grab the mouse");
  const before = yaw();
  await p.mouse.click(x, y);
  await until(
    () => locked(p),
    "one click in open water should acquire native pointer lock",
  );
  assert.equal(state().quest, null, "first click only enables look");
  await p.mouse.move(x + 72, y + 14, { steps: 6 });
  await until(
    () => yaw() < before - 0.07,
    "moving the mouse right with no button held should turn the diver right",
  );
  await p.mouse.down();
  await p.mouse.up();
  await until(
    () => !!state()?.quest,
    "a subsequent click uses the available action",
  );
  await p.keyboard.press("Escape");
  await until(() => unlocked(p), "Escape releases the pointer");
  await delay(250);
  const releasedYaw = yaw();
  await p.mouse.move(x - 60, y + 22, { steps: 4 });
  await delay(330);
  assert.equal(yaw(), releasedYaw, "free cursor should not steer");
  await p.locator("#log-toggle").click();
  await p.locator("#logbook[open]").waitFor();
  const speed = p.locator("#mouse-sensitivity");
  const oldSpeed = await speed.inputValue();
  await speed.focus();
  await speed.press("ArrowRight");
  assert.notEqual(
    await speed.inputValue(),
    oldSpeed,
    "mouse sensitivity is adjustable",
  );
  const chosen = await speed.inputValue();
  await p.locator("#close-log").click();
  assert.ok(await unlocked(p), "closing logbook must not auto-capture");
  await delay(1250);
  await p.mouse.click(x, y);
  await until(() => locked(p), "a new deliberate click can resume mouse look");
  await p.keyboard.press("j");
  await p.locator("#logbook[open]").waitFor();
  await until(() => unlocked(p), "logbook releases the cursor");
  await p.locator("#close-log").click();
  assert.ok(await unlocked(p));
  await p.reload();
  await p.locator("#solo").click();
  await p.locator("body.dive canvas").waitFor();
  await p.locator("#log-toggle").click();
  assert.equal(
    await p.locator("#mouse-sensitivity").inputValue(),
    chosen,
    "per-browser mouse speed survives reload",
  );
  await p.locator("#leave").click();
  await c.close();
  const fb = await game({ denied: true });
  await fb.p.mouse.click(fb.x, fb.y);
  await until(
    () =>
      fb.p
        .locator("#mouse-hint")
        .textContent()
        .then((t) => /drag/i.test(t)),
    "explain the drag fallback",
  );
  const initial = fb.yaw();
  await fb.p.mouse.move(fb.x, fb.y);
  await fb.p.mouse.down();
  await fb.p.mouse.move(fb.x + 64, fb.y, { steps: 5 });
  await fb.p.mouse.up();
  await until(() => fb.yaw() < initial - 0.06, "drag turns with lock denied");
  assert.ok(await unlocked(fb.p));
  await fb.c.close();
  const ph = await game({ touch: true });
  await ph.p.touchscreen.tap(ph.x, ph.y);
  assert.ok(await unlocked(ph.p));
  const a = ph.yaw(),
    cdp = await ph.c.newCDPSession(ph.p),
    point = (x, y) => [{ id: 1, x, y, radiusX: 4, radiusY: 4 }];
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: point(ph.x, ph.y),
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: point(ph.x + 60, ph.y - 15),
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await until(() => ph.yaw() < a - 0.08, "touch drag still turns the diver");
  assert.ok(await unlocked(ph.p));
  await ph.c.close();
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      base: url,
      nativePointerLock: true,
      buttonFreeTurn: true,
      escapeRelease: true,
      journalRelease: true,
      noAutomaticRelock: true,
      clickToInteract: true,
      sensitivityRemembered: true,
      deniedDragFallback: true,
      touchDragPreserved: true,
      pageErrors: errors,
    }),
  );
} finally {
  await b.close();
}
