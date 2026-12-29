// Use the real UI. Incoming snapshots verify positions, the boat and rewards.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir, readFile } from "node:fs/promises";
import manifest from "../package.json" with { type: "json" };
import { foxKey, shrines, score } from "../shared/foxfire.js";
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
      : process.env.FOX_CREW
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
    await p.locator("#foxfire").count(),
    1,
    "Foxfire must be playable at the pier",
  );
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
const crew = !!process.env.FOX_CREW,
  started = Date.now();
const stamp = () => Math.round((Date.now() - started) / 1000) + "s";
const record = (p) =>
  p.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), foxKey);
async function press(p, sel) {
  const b = p.locator(sel);
  if (p === phone) await b.tap();
  else await b.click();
}
async function until(p, selector) {
  try {
    await p.locator(selector).waitFor({ state: "attached", timeout: 38000 });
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
async function recall(p) {
  await press(p, "#log-toggle");
  await press(p, "#recall");
  await p.waitForFunction(() =>
    document.getElementById("air").textContent.includes("100%"),
  );
  await press(p, "#close-log");
}

let phone;
async function travel(p, leg, ready) {
  await until(p, `#face[data-leg="fox-${leg}"]`);
  await swim(p, `#fox-track[data-ready="${ready}"]`);
  await wait(140);
  assert.equal(
    await p.locator("#pulse-label").textContent(),
    ready === "Wait" ? "Pulse" : ready,
  );
  assert.equal(latest.get(p).quest, null);
  if (ready === "Light") {
    const covered = await p.locator("#fox-track").evaluate((node) => {
      const meter = node.getBoundingClientRect();
      return [...document.querySelectorAll("#play-ui button")]
        .filter((b) => {
          const r = b.getBoundingClientRect();
          return (
            r.width > 0 &&
            r.height > 0 &&
            r.left < meter.right &&
            r.right > meter.left &&
            r.bottom > meter.top &&
            r.top < meter.bottom
          );
        })
        .map((b) => b.id);
    });
    assert.deepEqual(covered, [], "timing window cannot overlap a control");
  }
  console.log(stamp(), leg, ready, me(p).pos, me(p).air + "% air");
}
async function flash(p, next) {
  await p.locator("#pulse:enabled").waitFor();
  if (p === phone) await press(p, "#pulse:enabled");
  else await p.keyboard.press("f");
  await until(p, `#face[data-leg="fox-${next}"]`);
  assert.equal(latest.get(p).profile.pearls, 0);
}
async function collect(p) {
  const saved = await record(p);
  assert.equal(saved.total, 1);
  assert.equal(saved.last.length, 3);
  await press(p, '#interact[data-action="foxfire"]');
  await p.locator("#fox-sheet:not([hidden])").waitFor();
  await p.locator("#fox-save:enabled").waitFor();
  const download = p.waitForEvent("download");
  await press(p, "#fox-save");
  const dl = await download,
    b = await readFile(await dl.path());
  assert.equal(b.toString("ascii", 1, 4), "PNG");
  assert.equal(b.readUInt32BE(16), 1600);
  assert.equal(b.readUInt32BE(20), 1000);
  assert.ok(b.length > 120000);
  if (out) await dl.saveAs(`${out}/lantern-bay.png`);
  console.log("Foxfire", b.length, score(saved.last));
  await press(p, "#fox-stop");
  await p.locator("#chart").waitFor({ state: "hidden" });
  await press(p, "#log-toggle");
  await press(p, "#leave");
  await p.locator("#lobby").waitFor();
  await p.reload({ waitUntil: "domcontentloaded" });
  await press(p, "#reef-open");
  await p.locator("#pocket[data-art=ready]").waitFor();
  await press(p, '[data-pet="12"][data-earned=yes]');
  await press(p, "#reef-toggle");
  await p.locator('[data-pet="12"][data-swimming=yes]').waitFor();
  await shot(p, "lagoon");
  await press(p, "#reef-share");
  const url = await p.locator("#reef-link").inputValue();
  assert.ok(new URL(url).hash.includes("c"));
  await press(p, "#reef-close");
  await p.goto(url, { waitUntil: "domcontentloaded" });
  await p.locator("#pocket[data-art=ready]").waitFor();
  await press(p, '[data-guest="12"]');
  const gift = await p.locator("#reef-link").inputValue();
  assert.ok(new URL(gift).hash.includes(".c."));
  assert.equal(new URL(gift).origin, new URL(base).origin);
  assert.equal(new URL(gift).search, "");
  console.log("Visit", gift);
  await shot(p, "visit");
  await press(p, "#reef-close");
}
async function solo() {
  const p = await page();
  await press(p, "#foxfire");
  await checkDiveView(p);
  await travel(p, "call-0", "Call");
  await shot(p, "cove");
  await flash(p, 0);
  await travel(p, 0, "Light");
  await press(p, "#open-map");
  await p.locator("#fox-sheet").waitFor();
  await shot(p, "map");
  await press(p, "#fox-stop");
  await p.locator("#chart").waitFor({ state: "hidden" });
  await press(p, "#open-map");
  await press(p, "#fox-tab");
  await press(p, "#fox-follow");
  await until(p, "#fox-track[data-ready=Light]");
  await shot(p, "shrine");
  await until(p, "#fox-track[data-gold=true]");
  await flash(p, 1);
  await recall(p);
  await travel(p, "call-1", "Call");
  await flash(p, 1);
  for (let i = 1; i < shrines.length; i++) {
    await travel(p, i, "Light");
    await p.locator("#pulse:enabled").waitFor();
    await until(p, "#fox-track[data-gold=true]");
    await flash(p, i === shrines.length - 1 ? "done" : i + 1);
  }
  await shot(p, "home");
  assert.ok(
    score((await record(p)).last).gold >= 1,
    "hit the timing window at least once",
  );
  await collect(p);
  await press(p, "#solo");
  await checkDiveView(p);
  await p.keyboard.press("e");
  await until(p, "#face[data-leg=out]");
  assert.equal(latest.get(p).quest, "tideglass/bell");
  console.log(
    "Solo call, pause, recall from first shrine, gold timing, print, reef resident, guest and new boat passed",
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
    await a.locator("body.dive #stage canvas").waitFor({ timeout: 79000 });
    assert.equal(latest.get(a).id, boat);
    await press(a, "#open-map");
    await press(a, "#fox-tab");
    await press(a, "#fox-follow");
    await until(a, '#face[data-leg="fox-call-0"]');
  }
  await travel(phone, "call-0", "Call");
  await flash(phone, 0);
  await until(p, '#face[data-leg="fox-0"]');
  await p.bringToFront();
  await travel(p, 0, "Wait");
  await phone.bringToFront();
  await travel(phone, 0, "Light");
  await until(p, "#fox-track[data-ready=Light]");
  await p.bringToFront();
  await flash(p, 1);
  await until(phone, '#fox-track[data-leader="1"]');
  await phone.bringToFront();
  await phone.setViewportSize({ width: 844, height: 390 });
  await checkDiveView(phone, true);
  await travel(phone, 1, "Wait");
  await p.bringToFront();
  await travel(p, 1, "Light");
  await phone.bringToFront();
  await flash(phone, 2);
  await until(p, '#fox-track[data-leader="0"]');
  await travel(phone, 2, "Light");
  await p.bringToFront();
  await travel(p, 2, "Light");
  await flash(p, "done");
  await until(phone, "#face[data-leg=fox-done]");
  const mine = await record(p),
    theirs = await record(phone);
  assert.deepEqual(mine.last, theirs.last);
  assert.equal(score(mine.last).relays, 3);
  assert.equal(mine.total, 1);
  assert.equal(theirs.total, 1);
  await phone.close();
  await p.waitForFunction(() => !document.querySelector("#fox-track").hidden);
  for (let n = 0; n < 80 && latest.get(p).crew.length !== 1; n++)
    await wait(125);
  assert.equal(latest.get(p).id, boat);
  assert.equal(latest.get(p).crew.length, 1);
  console.log(
    "Three alternating relays, both journals, actual touch hold and rotation, departure with same boat passed",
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
