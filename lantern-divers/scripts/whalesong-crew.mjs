// Two independent guest journals. Never join a boat that this test did not create.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { checkDiveView } from "./viewport-check.mjs";
const url = process.env.BASE || "http://127.0.0.1:17951/";
const out = process.env.QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
    "--disable-renderer-backgrounding",
    "--disable-background-timer-throttling",
  ],
});
const errors = [],
  seats = new Map();
async function player(touch) {
  const ctx = await b.newContext({
    viewport: touch ? { width: 390, height: 844 } : { width: 540, height: 355 },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: "reduce",
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(35000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("websocket", (ws) =>
    ws.on("framereceived", ({ payload }) => {
      const m = JSON.parse(payload.toString());
      if (m.phase) seats.set(p, m);
    }),
  );
  await p.goto(url, { waitUntil: "domcontentloaded" });
  await p.locator("#solo").waitFor();
  console.log(
    touch ? "phone" : "desktop",
    await p.locator("script[type=module][src]").first().getAttribute("src"),
  );
  return p;
}
async function map(p) {
  await p.bringToFront();
  await p.locator("#open-map").click();
  await p.locator("#chart[open]").waitFor();
}
async function leave(p) {
  await p.bringToFront();
  await p.locator("#log-toggle").click();
  await p.locator("#leave").click();
  await p.locator("#solo").waitFor();
}
async function shot(p, id) {
  if (out)
    await p.screenshot({
      path: `${out}/${id}.png`,
      fullPage: false,
      timeout: 35000,
    });
}
try {
  const a = await player(true),
    c = await player(false);
  // This tab predates both discoveries. It must not use its original blank
  // notebook when the player returns, even after a refused admission.
  const retry = await a.context().newPage();
  retry.on("pageerror", (e) => errors.push(e.message));
  await retry.goto(url, { waitUntil: "domcontentloaded" });
  await retry.locator("#whalesong").waitFor();
  assert.match(await retry.locator("#song-tease").innerText(), /lost calf/);
  await a.bringToFront();
  await a.locator("#create").tap();
  await a.locator("#waiting").waitFor();
  const boat = seats.get(a).id;
  await c.bringToFront();
  assert.equal(await c.evaluate(() => document.visibilityState), "visible");
  await c.locator(`[data-room-id="${boat}"]`).click();
  await c.locator("#waiting").waitFor();
  await a.bringToFront();
  await a.locator("#launch:enabled").tap();
  await checkDiveView(a, true);
  await c.locator("body.dive #stage canvas").waitFor();
  for (const p of [a, c]) {
    assert.equal(seats.get(p).id, boat);
    assert.equal(seats.get(p).crew.length, 2);
  }
  await map(a);
  await a.locator("#map-party").filter({ hasText: "D2" }).waitFor();
  await shot(a, "crew-map");
  await a.locator("#song-tab").tap();
  await a.locator('[data-site="harp"]').tap();
  await a.locator("#waypoint").filter({ hasText: "Kelp Harp" }).waitFor();
  await map(c);
  await c.locator("#song-tab").click();
  await c.locator('[data-site="organ"]').click();
  await c.locator("#waypoint").filter({ hasText: "Rose Organ" }).waitFor();
  await c.keyboard.down("w");
  try {
    await c
      .locator('#pulse:enabled:has-text("Record")')
      .waitFor({ timeout: 15000 });
  } finally {
    await c.keyboard.up("w");
  }
  await c.keyboard.press("f");
  for (const p of [a, c])
    await p
      .locator("#mission")
      .filter({ hasText: "1/3" })
      .waitFor({ timeout: 12000 });
  assert.match(await a.locator("#waypoint").innerText(), /Kelp Harp/);
  console.log(
    "Desktop recorded Rose Organ for both players. Phone kept its selected course.",
  );
  await a.bringToFront();
  await a.setViewportSize({ width: 844, height: 390 });
  await checkDiveView(a, true);
  const dev = await a.context().newCDPSession(a);
  const tap = (type, ...touchPoints) =>
    dev.send("Input.dispatchTouchEvent", { type, touchPoints });
  const center = async (sel, id) => {
    const r = await a.locator(sel).boundingBox();
    return {
      id,
      x: r.x + r.width / 2,
      y: r.y + r.height / 2,
      radiusX: 4,
      radiusY: 4,
    };
  };
  const stick = await center("#stick", 1),
    move = { ...stick, y: stick.y - 12 };
  await tap("touchStart", stick);
  await tap("touchMove", move);
  try {
    await a
      .locator('#pulse:enabled:has-text("Record")')
      .waitFor({ timeout: 22000 });
    await tap("touchStart", move, await center("#pulse", 2));
    await a
      .locator("#mission")
      .filter({ hasText: "2/3" })
      .waitFor({ timeout: 6000 });
  } finally {
    await tap("touchEnd");
  }
  await c
    .locator("#mission")
    .filter({ hasText: "2/3" })
    .waitFor({ timeout: 9000 });
  await map(a);
  await a.locator("#song-count").filter({ hasText: "2/3" }).waitFor();
  assert.ok(await a.locator('[data-site="well"]').isDisabled());
  await a.locator("#chart-close").tap();
  await leave(a);
  await c.bringToFront();
  await map(c);
  await c.waitForFunction(
    () => !document.querySelector("#map-party").textContent.includes("D1"),
  );
  assert.equal(seats.get(c).id, boat);
  assert.equal(seats.get(c).crew.length, 1);
  assert.equal(seats.get(c).profile.pearls, 0);
  assert.match(await c.locator("#song-count").innerText(), /2\/3/);
  await c.keyboard.press("Escape");
  await leave(c);
  console.log(
    "Shared second-thumb recording, rotation, host departure, original boat and untouched pearls passed.",
  );
  await c.close();
  await a.reload({ waitUntil: "domcontentloaded" });
  await a.locator("#song-tease").filter({ hasText: "2/3" }).waitFor();
  await a.locator("#whalesong").tap();
  await a.locator("#waypoint").filter({ hasText: "Nightglass" }).waitFor();
  // A refused tab can retry on the same socket. Its current choice must win
  // over the button it pressed when the journal was still busy.
  await retry.bringToFront();
  await retry
    .locator("#song-tease")
    .filter({ hasText: "2/3" })
    .waitFor({ timeout: 5000 });
  await retry.locator("#solo").tap();
  await retry.locator("#notice").filter({ hasText: "another tab" }).waitFor();
  await leave(a);
  await retry.bringToFront();
  await retry.locator("#whalesong").tap();
  await retry.locator("body.dive #stage canvas").waitFor();
  assert.match(
    await retry.locator("#waypoint").innerText(),
    /Nightglass/,
    "retry uses the chosen guided voyage",
  );
  await leave(retry);
  console.log(
    "Busy journal recovered on another tab with the requested course.",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Persisted on reload; resume picked the missing site. No browser errors.",
  );
} catch (e) {
  console.error("Browser errors", errors);
  throw e;
} finally {
  await b.close();
}
