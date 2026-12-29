// Edge cases: blocked storage, mobile reach, the clipboard, a second open tab
// and a direct visit while a no-motion supper runs. No fake profiles or saves.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { key, visit } from "../shared/pocket.js";
import { mkdir } from "node:fs/promises";
const base = process.env.BASE || "http://127.0.0.1:17951/",
  out = process.env.QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: ["--disable-dev-shm-usage", "--disable-gpu"],
});
const errors = [];
const shot = async (p, id) => {
  if (out) await p.screenshot({ path: `${out}/${id}.png` });
};
async function reachable(p, sel) {
  const hits = await p.locator(sel).evaluate((n) => {
    const r = n.getBoundingClientRect(),
      hit = (y) =>
        n.contains(document.elementFromPoint(r.x + r.width * 0.5, y));
    return hit(r.y + 3) && hit(r.bottom - 3);
  });
  assert.ok(hits, `${sel} is in reach without scrolling`);
}
function listen(p) {
  p.setDefaultTimeout(12500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
}
async function direct(p) {
  listen(p);
  await p.goto(base + "#pocket", {
    waitUntil: "domcontentloaded",
    timeout: 38000,
  });
  await p.locator("#pocket[open][data-art=ready]").waitFor();
  await reachable(p, "#reef-close");
}
let active;
try {
  const p = (active = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 320, height: 568 },
    reducedMotion: "reduce",
  }));
  await p.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Disabled", "SecurityError");
      },
    });
  });
  await direct(p);
  await p.locator("#reef-temp").waitFor();
  await p.tap('[data-pet="11"]');
  await shot(p, "small");
  await reachable(p, "#reef-toggle");
  await p.tap("#reef-toggle");
  for (let n = 0; n < 3; n++) {
    if (n === 2) await p.setViewportSize({ width: 740, height: 340 });
    await p.locator("#supper-ready").waitFor();
    await reachable(p, "#supper-ready");
    const order = await p
      .locator("[data-dish]")
      .evaluateAll((all) => all.map((n) => n.dataset.dish));
    await p.tap("#supper-ready");
    await reachable(p, '[data-food="0"]');
    for (const i of order) await p.tap(`[data-food="${i}"]`);
  }
  await p.tap("#supper-exit");
  await p.tap("#reef-toggle");
  await p.tap("#reef-close");
  await p.tap("#reef-open");
  await p.locator('[data-pet="11"][data-swimming=yes]').waitFor();
  await p.close();
  const ctx = await browser.newContext({
    permissions: ["clipboard-read", "clipboard-write"],
    viewport: { width: 1024, height: 680 },
    reducedMotion: "reduce",
  });
  const a = (active = await ctx.newPage());
  await direct(a);
  await a.click("#reef-decor");
  await a.click('[data-light="1"]');
  await a.click("#reef-share");
  await a.click("#reef-copy");
  await a
    .locator("#reef-note")
    .filter({ hasText: /copied/ })
    .waitFor();
  const original = await a.locator("#reef-link").inputValue();
  assert.equal(
    await a.evaluate(() => navigator.clipboard.readText()),
    original,
  );
  const b = (active = await ctx.newPage());
  await direct(b);
  await b.click("#reef-decor");
  await b.click('[data-prop="3"]');
  await b.click("#reef-remove");
  await b.close();
  active = a;
  await a.bringToFront();
  await a.waitForFunction(
    (input) => document.querySelector("#reef-link").value !== input,
    original,
  );
  const v = visit(new URL(await a.locator("#reef-link").inputValue()).hash);
  assert.equal(v.light, 1);
  assert.equal(v.decor[3], null);
  await a.click("#reef-decor");
  await a.click('[data-prop="2"]');
  const c = await a.locator("#reef-tank").boundingBox();
  const before = await a.evaluate((k) => localStorage.getItem(k), key);
  await a.mouse.move(c.x + c.width * 0.55, c.y + c.height * 0.83);
  await a.mouse.down();
  await a.keyboard.press("Escape");
  await a.mouse.up();
  assert.equal(await a.evaluate((k) => localStorage.getItem(k), key), before);
  await a.click("#reef-open");
  await a.click("#reef-share");
  assert.equal(
    visit(new URL(await a.locator("#reef-link").inputValue()).hash).decor[2],
    null,
  );
  await a.click("#reef-close");
  assert.equal(new URL(a.url()).hash, "");
  assert.deepEqual(errors, []);
  console.log(
    "Direct reef • blocked storage • small touch and rotated supper • real clipboard • live second tab • cancelled drag • zero console errors",
  );
} catch (e) {
  console.error(errors);
  if (active && !active.isClosed()) await shot(active, "failure");
  throw e;
} finally {
  await browser.close();
}
