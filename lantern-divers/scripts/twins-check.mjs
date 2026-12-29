// Use the real UI. Incoming snapshots verify positions, the boat and rewards.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir, readFile } from "node:fs/promises";
import manifest from "../package.json" with { type: "json" };
import { bridges, twinKey } from "../shared/twins.js";
import { checkDiveView } from "./viewport-check.mjs";
const base = process.env.BASE || "http://127.0.0.1:17951/",
  out = process.env.QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
const latest = new Map(),
  errors = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const me = (p) => latest.get(p).crew.find((m) => m.slot === latest.get(p).you);
async function page(touch = false) {
  const p = await browser.newPage({
    viewport: touch
      ? { width: 390, height: 844 }
      : process.env.TWIN_CREW
        ? { width: 650, height: 450 }
        : { width: 1024, height: 670 },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: Number(process.env.QA_DPR || 1),
    reducedMotion: touch ? "reduce" : "no-preference",
  });
  p.setDefaultTimeout(44000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("websocket", (ws) =>
    ws.on("framereceived", (e) => {
      const s = JSON.parse(e.payload.toString());
      if (s.phase) latest.set(p, s);
      else if (s.type === "motion" && latest.has(p))
        Object.assign(latest.get(p), { crew: s.crew, now: s.now });
    }),
  );
  await p.goto(base, { waitUntil: "domcontentloaded" });
  await p.locator("#solo:enabled").waitFor();
  assert.equal(
    (await p.locator("#revision").innerText()).toLowerCase(),
    `v${manifest.version}`,
  );
  console.log(
    base,
    await p.locator("script[type=module][src]").getAttribute("src"),
  );
  assert.ok(
    await p
      .locator("#shore-help")
      .evaluate((b) => b.getBoundingClientRect().bottom <= innerHeight),
    "help above fold",
  );
  return p;
}
async function shot(p, id) {
  if (!out) return;
  await p.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  await p.screenshot({ path: `${out}/${id}.png` });
}
const crew = !!process.env.TWIN_CREW,
  started = Date.now();
const stamp = () => Math.round((Date.now() - started) / 1000) + "s";
const record = (p) =>
  p.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), twinKey);
async function press(p, sel) {
  const b = p.locator(sel);
  if (p === phone) await b.tap();
  else await b.click();
}
async function until(p, selector) {
  try {
    await p.locator(selector).waitFor({ state: "attached", timeout: 25500 });
  } catch (e) {
    console.log(
      "miss",
      selector,
      me(p).pos,
      me(p).air,
      await p.locator("#face").textContent(),
      errors,
    );
    throw e;
  }
}
async function swim(p, selector) {
  if (p === phone) {
    const r = await p.locator("#face").boundingBox(),
      cdp = await p.context().newCDPSession(p);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ id: 1, x: r.x + 18, y: r.y + r.height / 2 }],
    });
    try {
      await until(p, selector);
    } finally {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await cdp.detach();
    }
  } else {
    await p.keyboard.down("g");
    try {
      await until(p, selector);
    } finally {
      await p.keyboard.up("g");
    }
  }
}
async function light(p, i, side) {
  await until(p, `#face[data-leg="twins-${i}:${side}"]`);
  await swim(p, "#pulse[data-near=true]");
  await wait(130);
  assert.equal(await p.locator("#pulse-label").textContent(), "Light");
  if (!i && side === "Sun") await shot(p, "sun");
  await press(p, "#pulse:enabled");
  await until(p, `#${side.toLowerCase()}-status[data-lit=true]`);
  console.log(
    stamp(),
    bridges[i].name,
    side,
    "D" + (latest.get(p).you + 1),
    me(p).pos,
    me(p).air + "% air",
  );
}
async function cross(p, i) {
  await until(p, `#face[data-leg="twins-${i}:arch"]`);
  if (!i) {
    await press(p, "#face");
    await wait(500);
    await shot(p, "arch");
  }
  await swim(
    p,
    i === 2
      ? "#face[data-leg=twins-done]"
      : `#face[data-leg^="twins-${i + 1}:"]`,
  );
  console.log(stamp(), bridges[i].name, "crossed", me(p).pos, me(p).air + "%");
  assert.equal(latest.get(p).profile.pearls, 0);
  assert.equal(latest.get(p).quest, null);
}
async function recall(p) {
  await press(p, "#log-toggle");
  await press(p, "#recall");
  await p.waitForFunction(() =>
    document.getElementById("air").textContent.includes("100%"),
  );
  await press(p, "#close-log");
}
async function save(p) {
  await p.locator("#twin-memory").waitFor();
  const data = await record(p);
  assert.equal(data.total, 1);
  assert.equal(data.best, crew ? 3 : 0);
  assert.equal(data.last.length, 3);
  assert.equal(data.worn, true);
  assert.equal(latest.get(p).profile.pearls, 0);
  const ready = p.waitForEvent("download");
  await press(p, "#flight-save");
  const item = await ready;
  const bytes = await readFile(await item.path());
  assert.equal(bytes.readUInt32BE(16), 1200);
  assert.equal(bytes.readUInt32BE(20), 880);
  assert.ok(bytes.length > 25000);
  if (out) await item.saveAs(out + "/flight.png");
  await press(p, "#moth-toggle");
  assert.equal((await record(p)).worn, false);
  console.log(
    "Flight card",
    bytes.length,
    "bytes;",
    data.last,
    "duets",
    data.best,
  );
}
let phone;
async function solo() {
  const p = await page();
  await shot(p, "harbor");
  if (process.env.POCKET_TRIP) {
    await press(p, "#reef-open");
    await press(p, '[data-pet="8"][data-earned="no"]');
    await press(p, "#reef-toggle");
  } else await press(p, "#twin-launch");
  await checkDiveView(p);
  await until(p, '#face[data-leg="twins-0:Sun"]');
  assert.equal(await p.locator("#interact").isVisible(), false);
  for (let i = 0; i < 3; i++) {
    const first = i % 2 ? "Moon" : "Sun";
    await light(p, i, first);
    if (i === 0) {
      await p.keyboard.press("m");
      await p.locator("#twin-sheet").waitFor();
      await shot(p, "map");
      await press(p, "#twin-stop");
      await p.keyboard.press("m");
      await press(p, "#twin-tab");
      await press(p, "#twin-follow");
    }
    await light(p, i, first === "Moon" ? "Sun" : "Moon");
    await cross(p, i);
    if (i === 1) await recall(p);
  }
  await shot(p, "moth");
  await press(p, "#interact");
  await save(p);
  await p.keyboard.press("Escape");
  await press(p, "#log-toggle");
  await press(p, "#leave");
  await p.locator("#solo").waitFor();
  await p.reload({ waitUntil: "domcontentloaded" });
  await p
    .locator("#twin-tease")
    .filter({ hasText: "1 flight completed" })
    .waitFor();
  await press(p, "#reef-open");
  await press(p, '[data-pet="8"][data-earned="yes"]');
  await press(p, "#reef-toggle");
  await p.locator('[data-pet="8"][data-swimming="yes"]').waitFor();
  await p.locator('#pocket[data-art="ready"]').waitFor();
  await shot(p, "lagoon");
  await press(p, "#reef-close");
  await press(p, "#solo");
  await checkDiveView(p);
  await p.keyboard.press("m");
  await press(p, "#twin-tab");
  assert.match(await p.locator("#twin-count").textContent(), /0 OF 3/);
  assert.equal(
    await p.locator("#moth-toggle").getAttribute("aria-pressed"),
    "false",
  );
  await press(p, "#moth-toggle");
  assert.equal((await record(p)).worn, true);
  await p.keyboard.press("Escape");
  await p.keyboard.press("e");
  await until(p, "#face[data-leg=out]");
  console.log(
    "Three real arches, pause/resume, recall, new boat, retained moth and first request passed",
  );
}
async function pair() {
  phone = await page(true);
  await press(phone, "#create");
  await phone.locator("#waiting").waitFor();
  const boat = latest.get(phone).id;
  const p = await page();
  await press(p, `[data-room-id="${boat}"]`);
  await p.locator("#waiting").waitFor();
  await phone.bringToFront();
  await press(phone, "#launch:enabled");
  for (const a of [p, phone]) {
    await a.bringToFront();
    await a.locator("body.dive #stage canvas").waitFor({ timeout: 71000 });
    assert.equal(latest.get(a).id, boat);
    await press(a, "#open-map");
    await press(a, "#twin-tab");
    await press(a, "#twin-follow");
    await press(a, "#open-map");
  }
  for (let i = 0; i < 3; i++) {
    const [one, two] = i % 2 ? [p, phone] : [phone, p];
    await one.bringToFront();
    await press(one, "#chart-close");
    await light(one, i, "Sun");
    // The map closes on low air. Refill BEFORE watching the partner, not
    // after their swim. This also checks a real recall keeps the Sun lit.
    await recall(one);
    await press(one, "#open-map");
    await one.locator("#twin-sheet").waitFor();
    await two.bringToFront();
    await press(two, "#chart-close");
    if (i === 1) {
      await phone.setViewportSize({ width: 844, height: 390 });
      await checkDiveView(phone, true);
    }
    await light(two, i, "Moon");
    await cross(two, i);
    await recall(two);
    await press(two, "#open-map");
    await until(one, `#spans li:nth-child(${i + 1})[data-span=past]`);
    assert.equal(latest.get(one).id, boat);
    assert.equal(latest.get(two).id, boat);
    console.log(
      stamp(),
      "Both journals aboard, crossing confirmed on partner map",
    );
  }
  await phone.bringToFront();
  await phone.locator("#twin-memory").waitFor();
  const guest = await record(phone);
  assert.deepEqual(guest.last, [
    [0, 1, 1],
    [1, 0, 0],
    [0, 1, 1],
  ]);
  await p.bringToFront();
  assert.deepEqual((await record(p)).last, guest.last);
  await save(p);
  assert.equal((await record(phone)).worn, true);
  await phone.close();
  await p.waitForFunction(
    () => !document.getElementById("map-party").textContent.includes("D1"),
  );
  assert.equal(latest.get(p).id, boat);
  assert.equal(latest.get(p).crew.length, 1);
  console.log(
    "All three duets in two real profiles, exchanged roles, touch and rotation, matching records, independent settings and host departure passed",
  );
}
try {
  if (crew) await pair();
  else await solo();
  assert.deepEqual(errors, []);
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
