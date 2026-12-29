// Play normal games using only rooms opened by this run. QA_OUTPUT holds optional screenshots.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const base = new URL(process.env.BASE || "http://127.0.0.1:17941/").href,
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
  const errors = [],
    latest = new Map(),
    pages = [];
  async function device(width, height, touch, fallback = false) {
    const ctx = await browser.newContext({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: 1,
    });
    if (fallback)
      await ctx.addInitScript(() => {
        const base = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
          return kind === "webgl2" ? null : base.call(this, kind, ...args);
        };
      });
    const page = await ctx.newPage();
    page.setDefaultTimeout(28000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("websocket", (ws) =>
      ws.on("framereceived", (m) => {
        const s = JSON.parse(m.payload.toString());
        if (s.phase) latest.set(page, s);
      }),
    );
    pages.push(page);
    await page.goto(base);
    return page;
  }
  async function shot(p, label) {
    if (out)
      await p.screenshot({ path: `${out}/${label}.png`, fullPage: true });
  }
  async function fit(p) {
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "no horizontal overflow",
    );
    const board = await p.locator("#board").boundingBox();
    assert.ok(
      board.width >= 210 &&
        board.height / board.width > 1.24 &&
        board.height / board.width < 1.26,
    );
  }
  async function gesture(p, touch, power = 0.72, cancel = false) {
    const el = p.locator("#board");
    await el.scrollIntoViewIfNeeded();
    const r = await el.boundingBox(),
      x = r.x + r.width * 0.48,
      y = r.y + r.height * 0.42,
      end = y + (power * 1.75 * r.height) / 9;
    if (touch) {
      const c = await p.context().newCDPSession(p);
      const e = (type, y, stop = false) =>
        c.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: stop ? [] : [{ x, y, radiusX: 4, radiusY: 4, id: 1 }],
        });
      await e("touchStart", y);
      for (let i = 1; i <= 6; i++)
        await e("touchMove", y + ((end - y) * i) / 6);
      await e(cancel ? "touchCancel" : "touchEnd", end, true);
      await c.detach();
    } else {
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x, end, { steps: 8 });
      await p.mouse.up();
    }
  }
  const desktop = await device(1280, 850, false),
    phone = await device(390, 844, true, true),
    tablet = await device(820, 1180, true, true);
  await Promise.all(pages.map(fit));
  await shot(desktop, "lobby-desktop");
  await shot(phone, "lobby-phone");
  // Each size can finish independently, without another browser in its table.
  for (const [p, touch, label] of [
    [phone, true, "phone"],
    [tablet, true, "tablet"],
    [desktop, false, "desktop"],
  ]) {
    await p.locator("#solo").click();
    await p.locator("#launch").waitFor();
    if (label === "desktop")
      await p.waitForFunction(
        () => document.getElementById("board").dataset.renderer === "three",
      );
    if (label === "tablet")
      assert.equal(
        await p.locator("#board").getAttribute("data-renderer"),
        "canvas",
      );
    assert.match(
      await p.locator("#board-mode").innerText(),
      /YOUR FLICK.*P1.*1\/3/,
      "turn and cap visible at the top of the board",
    );
    await fit(p);
    if (touch) {
      await gesture(p, true, 0.4, true);
      await p.waitForTimeout(120);
      assert.equal(latest.get(p).used[0], 0, "cancel does not spend a flick");
      assert.equal(
        await p.locator("#power").inputValue(),
        "65",
        "cancel restores original strength",
      );
    }
    await shot(p, "aim-" + label);
    await gesture(p, touch);
    await p.locator("#result").waitFor();
    const solo = latest.get(p);
    assert.equal(solo.used[0], 1);
    assert.equal(solo.scores[0], 5);
    assert.equal(await p.locator("#verdict").innerText(), "Bullseye!");
    await shot(p, "won-" + label);
    await p.locator("#again").click();
    await p.locator("#launch").waitFor();
    assert.equal(latest.get(p).layout, 1);
    await p.locator("#power").focus();
    await p.keyboard.press("Home");
    await p.locator("#launch").click();
    await p.waitForFunction(() =>
      document.getElementById("eyebrow").textContent.includes("FLICK 2"),
    );
    assert.equal(latest.get(p).used[0], 1, "slider and launch control work");
    await p.locator("#leave").click();
  }
  // Actual open table, not an arbitrary public listing. Change the tablet to landscape mid-session.
  await tablet.setViewportSize({ width: 1024, height: 768 });
  await fit(tablet);
  await desktop.locator("#create").click();
  await desktop.locator("#waiting").waitFor();
  const name = await desktop.locator("#table-name").innerText(),
    id = latest.get(desktop).id;
  const join = (p) =>
    p.getByRole("button", { name: "Join " + name, exact: true });
  await join(tablet).waitFor();
  assert.equal(await join(tablet).getAttribute("data-table-id"), id);
  await join(tablet).tap();
  await desktop.locator("#start").click();
  await desktop.locator("#launch").waitFor();
  await join(phone).waitFor({ state: "detached" });
  for (let i = 0; i < 6; i++) {
    const p = i % 2 ? tablet : desktop;
    await p.locator("#hold").waitFor();
    const s = latest.get(p);
    assert.equal(s.active, s.you);
    assert.equal(
      s.used.reduce((a, b) => a + b, 0),
      i,
    );
    if (i < 2) {
      await gesture(p, i % 2 === 1, 0.65);
    } else if (i === 2) {
      await p.locator("#board").focus();
      await p.keyboard.press("ArrowLeft");
      await p.keyboard.press("Space");
    } else {
      await p.locator("#hold").click();
    }
  }
  await Promise.all(
    [desktop, tablet].map((p) => p.locator("#result").waitFor()),
  );
  assert.deepEqual(latest.get(tablet).scores, latest.get(desktop).scores);
  assert.deepEqual(latest.get(desktop).used, [3, 3]);
  await shot(tablet, "party-result-landscape");
  await desktop.locator("#again").click();
  await tablet.locator("#again").tap();
  await tablet.locator("#launch").waitFor();
  assert.equal(latest.get(tablet).layout, 1);
  assert.equal(latest.get(tablet).active, 1);
  await tablet.locator("#leave").click();
  await desktop.locator("#waiting").waitFor();
  await join(phone).waitFor();
  await desktop.locator("#leave").click();
  await join(phone).waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      base,
      solo: ["desktop mouse", "phone touch", "tablet touch"],
      cancelSafe: true,
      desktopRenderer: "Three.js",
      tabletFallback: "Canvas 2D",
      tabletPortraitAndLandscape: true,
      partyPublicJoin: true,
      partyRounds: 3,
      sharedResult: true,
      rematch: true,
      disconnectRecovered: true,
      keyboardFlick: true,
      consoleErrors: errors,
    }),
  );
} finally {
  await browser.close();
}
