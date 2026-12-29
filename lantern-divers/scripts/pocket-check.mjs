// Two clean profiles. Only use the visible menu, the actual share links and downloads.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { visit, key, menu } from "../shared/pocket.js";
import manifest from "../package.json" with { type: "json" };
const base = process.env.BASE || "http://127.0.0.1:17951/",
  out = process.env.QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: ["--disable-dev-shm-usage", "--disable-gpu"],
});
const errors = [],
  connections = [];
const page = async (touch = false) => {
  const p = await browser.newPage({
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: touch ? "reduce" : "no-preference",
    viewport: touch
      ? { width: 390, height: 844 }
      : { width: 1296, height: 800 },
    acceptDownloads: true,
  });
  p.setDefaultTimeout(10000);
  p.setDefaultNavigationTimeout(35000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("websocket", (ws) => connections.push(new URL(ws.url()).pathname));
  return p;
};
const shoot = async (p, name) => {
  if (out) await p.screenshot({ path: `${out}/${name}.png` });
};
const saved = (p) =>
  p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const link = (p) => p.locator("#reef-link").inputValue();
async function check(p) {
  await p.locator("#pocket[open][data-art=ready]").waitFor();
  const result = await p.evaluate(() => {
    const d = document.querySelector("#pocket"),
      c = document.querySelector("#reef-tank"),
      close = document.querySelector("#reef-close").getBoundingClientRect(),
      rect = c.getBoundingClientRect();
    return {
      overflow: [d, document.querySelector("#reef-tools")].some(
        (n) => n.scrollWidth > n.clientWidth + 1,
      ),
      back:
        close.bottom <= innerHeight &&
        close.right <= innerWidth &&
        close.top >= 0,
      focus: d.contains(document.activeElement),
      art:
        rect.width > 160 &&
        rect.height > 135 &&
        c.width > 150 &&
        c.getContext("2d").getImageData(c.width / 2, c.height / 2, 1, 1)
          .data[3] === 255,
    };
  });
  assert.deepEqual(result, {
    overflow: false,
    back: true,
    focus: true,
    art: true,
  });
}
async function meal(p, perfect) {
  await p.click("#supper-start");
  for (let n = 0; n < 3; n++) {
    const dishes = p.locator("#reef-order [data-dish]");
    await dishes.first().waitFor();
    const order = await dishes.evaluateAll((a) =>
      a.map((e) => Number(e.dataset.dish)),
    );
    assert.equal(order.length, n + 2);
    if (n === 2) await shoot(p, perfect ? "supper" : "practice");
    await p.click("#supper-ready");
    assert.equal(await dishes.count(), 0);
    if (!perfect && n === 0) {
      await p.keyboard.press(String(1 + ((order[0] + 1) % menu.length)));
      await p.locator("#supper-ready").waitFor();
      await p.click("#supper-ready");
    }
    if (!perfect && n === 1) {
      await p.click("#supper-peek");
      await p.click("#supper-ready");
    }
    for (const i of order) {
      if (perfect) await p.keyboard.press(String(i + 1));
      else await p.click(`[data-food="${i}"]`);
    }
    await check(p);
  }
  assert.equal((await saved(p)).best, perfect ? 3 : 1);
  await p.click("#supper-exit");
}
let active;
try {
  const a = (active = await page());
  await a.goto(base, { waitUntil: "domcontentloaded" });
  assert.equal(
    await a.locator("#reef-open").count(),
    1,
    "a permanent shore entrance",
  );
  assert.equal(
    await a.locator("#revision").innerText(),
    `v${manifest.version}`,
  );
  await a.focus("#reef-open");
  await a.keyboard.press("Enter");
  await check(a);
  await shoot(a, "fresh");
  assert.equal(await a.locator("[data-pet]").count(), 13);
  assert.equal(await a.locator("[data-pet][data-earned=yes]").count(), 2);
  await a.click('[data-pet="8"]');
  assert.match(await a.innerText("#reef-hint"), /Twin Lights/);
  await a.click("#reef-tank");
  await meal(a, false);
  await meal(a, true);
  await a.click('[data-pet="11"]');
  await a.click("#reef-toggle");
  assert.equal((await saved(a)).wins, 2);
  await a.click("#reef-decor");
  await a.click('[data-light="2"]');
  await a.click('[data-prop="2"]');
  const rect = await a.locator("#reef-tank").boundingBox();
  await a.mouse.move(rect.x + rect.width * 0.53, rect.y + rect.height * 0.52);
  await a.mouse.down();
  await a.mouse.move(rect.x + rect.width * 0.44, rect.y + rect.height * 0.85, {
    steps: 5,
  });
  await a.mouse.up();
  const placed = visit((await saved(a)).home);
  assert.deepEqual(placed.decor[2], [44, 85]);
  assert.deepEqual(placed.fish, [0, 1, 11]);
  assert.equal(placed.light, 2);
  await a.focus("#reef-tank");
  await a.keyboard.press("ArrowRight");
  assert.ok(visit((await saved(a)).home).decor[2][0] > 44);
  await a.click("#reef-undo");
  assert.deepEqual(visit((await saved(a)).home), placed);
  await a.click('[data-prop="1"]');
  await a
    .locator("#reef-tank")
    .click({ position: { x: rect.width * 0.64, y: rect.height * 0.91 } });
  await check(a);
  await shoot(a, "decor");
  await a.keyboard.press("Escape");
  await a.locator("#pocket").waitFor({ state: "hidden" });
  assert.equal(await a.evaluate(() => document.activeElement.id), "reef-open");
  await a.reload({ waitUntil: "domcontentloaded" });
  await a.click("#reef-open");
  await check(a);
  await shoot(a, "home");
  await a.click("#reef-share");
  const url = await link(a),
    home = visit(new URL(url).hash);
  assert.equal(new URL(url).origin, new URL(base).origin);
  assert.equal(new URL(url).search, "");
  assert.deepEqual(home, visit((await saved(a)).home));
  assert.ok(home.decor.every(Boolean));
  const b = (active = await page(true));
  await b.goto(url, { waitUntil: "domcontentloaded" });
  await check(b);
  assert.equal(await saved(b), null);
  assert.deepEqual(
    await b
      .locator("[data-guest]:visible")
      .evaluateAll((nodes) => nodes.map((n) => n.dataset.guest)),
    ["0", "1"],
  );
  await b.tap('[data-guest="1"]');
  const reply = await link(b);
  assert.deepEqual(visit(new URL(reply).hash), { ...home, guest: 1 });
  await shoot(b, "phone");
  await b.setViewportSize({ width: 844, height: 390 });
  await check(b);
  await shoot(b, "rotated");
  await b.tap("#reef-pin");
  assert.equal((await saved(b)).kept, new URL(reply).hash);
  await b.tap("#reef-mine");
  assert.equal(
    await b.locator('[data-pet="11"]').getAttribute("data-earned"),
    "no",
  );
  await b.setViewportSize({ width: 320, height: 568 });
  await b.tap("#reef-decor");
  await check(b);
  await b.tap('[data-prop="1"]');
  const t = await b.locator("#reef-tank").boundingBox();
  await b.touchscreen.tap(t.x + t.width * 0.54, t.y + t.height * 0.89);
  assert.ok(visit((await saved(b)).home).decor[1]);
  await b.tap("#reef-share");
  await b.tap("#reef-kept");
  assert.equal(await link(b), reply);
  await b.tap("#reef-close");
  await b.close();
  active = a;
  await a.goto(reply, { waitUntil: "domcontentloaded" });
  await a.locator("#reef-mine").waitFor();
  await check(a);
  await shoot(a, "visit");
  const file = a.waitForEvent("download");
  await a.click("#reef-file");
  const dl = await file,
    bytes = await readFile(await dl.path());
  assert.equal(bytes.toString("ascii", 1, 4), "PNG");
  assert.equal(bytes.readUInt32BE(16), 1600);
  assert.equal(bytes.readUInt32BE(20), 1000);
  assert.ok(bytes.length > 100000);
  if (out) await dl.saveAs(`${out}/postcard.png`);
  // Read the actual print. The gold visit badge and dark ink must survive the
  // two-pass lighting even when the same animal appears twice.
  const ink = await a.evaluate(async (data) => {
    const img = new Image();
    img.src = "data:image/png;base64," + data;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const c = canvas.getContext("2d");
    c.drawImage(img, 0, 0);
    const pixels = c.getImageData(24, 24, 1552, 828).data;
    let dark = 0,
      gold = 0;
    for (let j = 0; j < pixels.length; j += 4) {
      if (pixels[j] === 27 && pixels[j + 1] === 55 && pixels[j + 2] === 65)
        dark++;
      if (pixels[j] === 255 && pixels[j + 1] === 223 && pixels[j + 2] === 148)
        gold++;
    }
    return { dark, gold };
  }, bytes.toString("base64"));
  assert.ok(
    ink.dark > 15 && ink.gold > 200,
    `Guest badge washed out in PNG: ${JSON.stringify(ink)}`,
  );
  await a.click("#reef-pin");
  assert.deepEqual(visit((await saved(a)).home), home);
  await a.click("#reef-mine");
  await a.click("#reef-share");
  assert.equal(await link(a), url);
  await a.click("#reef-kept");
  assert.equal(await link(a), reply);
  await a.click("#reef-close");
  await a.goto(base + "#reef=broken");
  await a.locator("#pocket[open]").waitFor();
  assert.match(await a.innerText("#reef-note"), /incomplete|invalid/i);
  assert.deepEqual(visit((await saved(a)).home), home);
  assert.deepEqual(connections, []);
  assert.deepEqual(errors, []);
  console.log(
    `v${manifest.version} • two profiles • wrong bite, peek, 1 then 3 stars • Miso + aurora • mouse, keyboard & touch layout • visitor round trip + pin • PNG ${bytes.length} bytes • no room connections or console errors`,
  );
} catch (e) {
  if (active && !active.isClosed()) await shoot(active, "failure");
  console.error(errors);
  throw e;
} finally {
  await browser.close();
}
