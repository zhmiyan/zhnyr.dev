// A real guest drives the other player's camera. Only join this test's own seat.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { WebSocket } from "ws";
import { getShop, SHOP } from "../core/shop.js";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
const map = process.env.MAP || "mart",
  shop = getShop(map);
const base = new URL(process.env.BASE || "http://127.0.0.1:17931/"),
  out = process.env.QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: [
    "--enable-unsafe-swiftshader",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--disable-dev-shm-usage",
    "--disable-gpu-shader-disk-cache",
  ],
});
const page = await browser.newPage({
  viewport: { width: 1024, height: 620 },
  reducedMotion: process.env.MOTION ? "no-preference" : "reduce",
  deviceScaleFactor: Number(process.env.QA_DPR || 1),
});
page.setDefaultTimeout(35000);
let host, guest, ws;
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
  if (m.text().includes("3D unavailable")) console.error(m.text());
});
page.on("websocket", (s) =>
  s.on("framereceived", (m) => {
    host = JSON.parse(m.payload);
  }),
);
const act = (m) => ws.send(JSON.stringify(m));
const capture = (name) =>
  out && page.screenshot({ path: `${out}/${name}.png`, scale: "css" });
try {
  await page.goto(base.href);
  await page.click(`[data-map="${map}"]`);
  await page.click("#create");
  await page.locator("#room-name").waitFor();
  const url = new URL("./socket", base);
  url.protocol = base.protocol === "https:" ? "wss:" : "ws:";
  ws = new WebSocket(url, { origin: base.origin });
  ws.on("message", (b) => (guest = JSON.parse(b)));
  await once(ws, "open");
  act({ type: "join", id: host.id, map });
  const aim = (p) => {
    const { x, z } = host.position;
    const d = [p.x - x, p.base + p.h / 2 - SHOP.eye, p.z - z];
    return d.map((v) => v / Math.hypot(...d));
  };
  const decoy = shop.byId(
    map === "lantern" ? "B4" : map === "polar" ? "C2" : "B2",
  );
  const real = map === "mart" ? "B3" : map === "polar" ? "C3" : "A4";
  const pick = (id) => page.click(`[data-prop="${id}"]`);
  await pick(real);
  await page.locator(`[data-prop="${real}"][aria-pressed=true]`).waitFor();
  await page
    .locator("#lookout canvas[data-camera=prop], #lookout.flat")
    .first()
    .waitFor();
  assert.ok(
    await page.locator("#lookout canvas[data-camera=prop]").count(),
    "live prop camera",
  );
  // A heavily throttled software GPU may cross the auto-lock while warming.
  if (host.phase === "hide")
    await page.evaluate(() => {
      const lock = document.querySelector("#lock");
      if (!lock.hidden) lock.click();
    });
  await page.locator("#lock").waitFor({ state: "hidden" });
  assert.equal(host.map, map);
  assert.equal(host.disguise, real);
  assert.ok(!("disguise" in guest));
  act({ type: "move", front: 1, side: 0, yaw: 0, pitch: -0.12 });
  await page.waitForTimeout(850);

  assert.ok(host.position.z < 3.85);
  assert.equal(host.disguise, real);
  const dir = aim(decoy);
  act({
    type: "move",
    front: 0,
    side: 0,
    yaw: Math.atan2(-dir[0], -dir[2]),
    pitch: Math.asin(dir[1]),
  });
  await page.locator(`[data-prop="${decoy.id}"].targeted`).waitFor();
  await page.waitForTimeout(330);
  await capture(`${map}-live-prop`);
  await page.click("#camera");
  await page.locator("#lookout canvas[data-camera=eyes]").waitFor();
  await capture(`${map}-eyes`);
  await page.click("#camera");
  await page.locator("#lookout canvas[data-camera=prop]").waitFor();
  await page.click("#bluff");
  await pick(decoy.id);
  await page.locator(`[data-prop="${decoy.id}"].bait`).waitFor();
  assert.equal(host.disguise, real);
  assert.ok(!("bluff" in guest));
  act({ type: "tag", dir });
  await page.waitForFunction(
    () => document.querySelector("#darts").innerText === "2",
  );
  assert.equal(host.fooled, 1);
  assert.equal(host.shot, decoy.id);
  await pick("A2");
  await page.locator('[data-prop="A2"][aria-pressed=true]').waitFor();
  assert.ok(host.hopIn > 0 && host.bluffIn > 0);
  await page.click("#radar");
  await page.locator("#radar[aria-pressed=true]").waitFor();
  await page.click("#radar");
  for (let i = 0; i < 2; i++) {
    await page.waitForTimeout(450);
    act({ type: "tag", dir });
  }
  await page.locator("#result").waitFor();
  assert.equal(host.result, "out");
  assert.equal(guest.result, "out");
  assert.match(await page.innerText("#receipt"), /decoys: 1/);
  await page.click("#again");
  act({ type: "again" });
  await page.locator("#shutter").waitFor();
  assert.equal(host.role, "hunter");
  assert.equal(host.map, map);
  act({ type: "lock" });
  await page.locator("#stage canvas[data-camera=hunt]").waitFor();
  await capture(`${map}-aisles`);
  await page.click("#menu");
  await page.click("#quit");
  await page.locator("#lobby").waitFor();
  assert.deepEqual(errors, []);
  console.log({
    base: base.href,
    map,
    propCam: true,
    hunterPOV: true,
    guestWalk: true,
    decoy: decoy.id,
    fooled: true,
    hop: "A2",
    result: "out",
    swapped: true,
    errors,
  });
} catch (e) {
  console.error(
    errors,
    await page.evaluate(() => ({
      status: document.querySelector("#stage-note")?.textContent,
      screen: document.body.innerText,
      canvases: [...document.querySelectorAll("canvas")].map((c) => [
        c.parentElement.id,
        c.width,
        c.height,
        c.clientWidth,
        c.clientHeight,
        c.dataset.camera,
      ]),
    })),
  );
  throw e;
} finally {
  ws?.close();
  await browser.close();
}
