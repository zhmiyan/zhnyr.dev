// Use the real UI. Incoming snapshots verify positions, the boat and rewards.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import manifest from "../package.json" with { type: "json" };
import { dist, district as d } from "../shared/world.js";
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
      : process.env.PILOT_CREW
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
async function phase(p, leg, timeout = 19500) {
  try {
    await p
      .locator(`#face[data-leg="${leg}"]`)
      .waitFor({ state: "attached", timeout });
  } catch (e) {
    console.log(
      "Expected",
      leg,
      "actual",
      await p.locator("#face").textContent(),
      me(p).pos,
      "errors",
      errors,
    );
    throw e;
  }
}
async function swim(p, leg, key = "g") {
  await p.keyboard.down(key);
  try {
    await phase(p, leg);
  } finally {
    await p.keyboard.up(key);
  }
  await p.locator("#interact:visible").waitFor();
}
async function touchHold(p, leg) {
  const rect = await p.locator("#face").boundingBox(),
    cdp = await p.context().newCDPSession(p);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ id: 1, x: rect.x + 20, y: rect.y + rect.height / 2 }],
  });
  try {
    await phase(p, leg);
  } finally {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await cdp.detach();
  }
}
async function solo() {
  const p = await page(),
    k = p.keyboard;
  await shot(p, "shore");
  await p.locator("#shore-help").click();
  await p.locator("#begin").waitFor();
  await p.locator("[data-topic=inputs]").click();
  await p.locator("#key-setup summary").click();
  await p.locator("#bind-guide").selectOption("KeyT");
  assert.equal(
    await p.locator("#bind-interact option[value=KeyT]").isDisabled(),
    true,
  );
  await k.press("Escape");
  await p.locator("#solo").click();
  await checkDiveView(p);
  await phase(p, "offer");
  await k.press("j");
  await p.locator("#follow-pitch").uncheck();
  await k.press("Escape");
  await k.down("w");
  await wait(1550);
  await k.up("w");
  await phase(p, "pier");
  await k.press("e");
  await p
    .locator("#notice[data-visible=true]")
    .filter({ hasText: /moor/i })
    .waitFor();
  assert.equal(latest.get(p).quest, null);
  await swim(p, "offer", "t");
  await k.press("e");
  await phase(p, "out");
  assert.match(await p.locator("#steer-tip").innerText(), /C to 4.8/);
  await k.press("e");
  await p
    .locator("#notice[data-visible=true]")
    .filter({ hasText: /within 2 m/ })
    .waitFor();
  await k.press("/");
  await p.locator("#guidebook[open] #inputs").waitFor();
  assert.match(await p.locator("#swim-style").innerText(), /Level swim/);
  await k.press("Escape");
  await k.press("m");
  await p.locator("#course-sheet").waitFor();
  assert.equal(
    await p.locator("#course-tab").getAttribute("aria-pressed"),
    "true",
  );
  assert.match(await p.locator("#course-title").innerText(), /Ferry bell/);
  await shot(p, "route");
  await p.locator("#course-face").click();
  await k.down("g");
  await wait(490);
  await k.up("g");
  await wait(600);
  const rest = me(p).pos;
  await wait(390);
  assert.ok(dist(rest, me(p).pos) < 0.15, "release stops assisted swim");
  if (
    latest.get(p).carrier === null &&
    (await p.locator("#interact").isHidden())
  )
    await swim(p, "take");
  await phase(p, "take");
  assert.equal(latest.get(p).carrier, null);
  await shot(p, "find");
  await k.press("e");
  await phase(p, "home");
  assert.match(await p.locator("#steer-tip").innerText(), /Space/);
  await swim(p, "bank");
  assert.equal(latest.get(p).carrier, latest.get(p).you);
  await k.press("e");
  await phase(p, "fit");
  assert.equal(latest.get(p).profile.pearls, 3);
  await k.press("j");
  await p.locator("#recent-log").filter({ hasText: "+3 pearls" }).waitFor();
  await p.locator("#leave").click();
  await p.locator("#lobby").waitFor();
  await p.reload({ waitUntil: "domcontentloaded" });
  await p
    .locator("#story-mark")
    .filter({ hasText: /1\/3.*Amber/ })
    .waitFor();
  await p.locator("#reef-open").click();
  const turtle = p.locator('[data-pet="7"][data-earned="yes"]');
  await turtle.click();
  await p.locator("#reef-toggle").click();
  assert.equal(await turtle.getAttribute("data-swimming"), "yes");
  await p.locator("#reef-close").click();
  await p.locator("#solo").click();
  await checkDiveView(p);
  await phase(p, "fit");
  console.log("Kept Amber cue, level swim and alternate key after reload.");
  for (const q of d.requests.slice(1)) {
    await k.press("e");
    await p.locator("#upgrade:enabled").click();
    await p
      .locator("#equipment")
      .filter({ hasText: d.lenses[q.lens - 1].name })
      .waitFor();
    await k.press("Escape");
    await phase(p, "offer");
    await k.press("e");
    await phase(p, "out");
    if (q.lens === 2) await shot(p, "turn");
    await swim(p, "take", "t");
    assert.equal(latest.get(p).carrier, null);
    await k.press("e");
    await phase(p, "home");
    await swim(p, "bank");
    await k.press("e");
    await p.waitForFunction(
      (i) => document.querySelectorAll("#lamplight .lit").length === i,
      q.lens,
    );
    console.log("Returned", q.item, latest.get(p).profile.pearls, "pearls");
  }
  assert.equal(latest.get(p).chapterDone, true);
  assert.equal(latest.get(p).profile.pearls, 8);
  console.log(
    "No hidden autoplay: all three pickups and hand-ins required input. Guidance, level mode, both roofs, history and persistence passed.",
  );
}
async function crew() {
  const h = await page(true);
  await h.locator("#crew-help").tap();
  await h.locator("#team").waitFor();
  await shot(h, "guide");
  await h.locator("#guide-close").tap();
  await h.locator("#create").tap();
  await h.locator("#waiting").waitFor();
  const id = latest.get(h).id;
  const p = await page();
  await p.locator(`[data-room-id="${id}"]`).click();
  await p.locator("#waiting").waitFor();
  await h.bringToFront();
  await h.locator("#launch:enabled").tap();
  await phase(h, "offer");
  await h.locator("body.dive #stage canvas").waitFor({ timeout: 78000 });
  await h.locator("#interact").tap();
  await phase(h, "out");
  await p.bringToFront();
  await p.locator("body.dive #stage canvas").waitFor({ timeout: 78000 });
  await phase(p, "out");
  await p.keyboard.press("m");
  await p.locator("#course-sheet").waitFor();
  await h.bringToFront();
  await checkDiveView(h, true);
  await shot(h, "phone");
  await touchHold(h, "take");
  await h.locator("#interact").tap();
  await phase(h, "home");
  await phase(p, "escort");
  assert.match(await p.locator("#course-detail").innerText(), /Diver 1/);
  await h.setViewportSize({ width: 844, height: 390 });
  await checkDiveView(h, true);
  await touchHold(h, "bank");
  await h.locator("#interact").tap();
  await phase(h, "fit");
  await h.locator("#log-toggle").tap();
  await p.bringToFront();
  await p
    .locator("#map-last")
    .filter({ hasText: /Crew.*bell returned.*\+3/ })
    .waitFor();
  assert.match(await p.locator("#course-title").innerText(), /Amber/);
  await shot(p, "crew-credit");
  for (const diver of [h, p]) {
    assert.equal(latest.get(diver).profile.pearls, 3);
    assert.equal(latest.get(diver).id, id);
  }
  await p.keyboard.press("Escape");
  await p.keyboard.press("j");
  await p
    .locator("#recent-log")
    .filter({ hasText: /Crew.*\+3/ })
    .waitFor();
  console.log(
    "Two independent seats. Touch-only out and back, rotation, escort role and both awards while the map was open.",
  );
}
try {
  if (process.env.PILOT_CREW) await crew();
  else await solo();
  assert.deepEqual(errors, []);
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
