// Optional end-to-end check against your own running instance, not part of production.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { PerspectiveCamera, Vector3 } from "three";
import { SHOP, byId } from "../core/shop.js";
const base = new URL(process.env.BASE || "http://127.0.0.1:17931/").href;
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
try {
  const deviceScaleFactor = Number(process.env.QA_DPR || 1);
  const mobile = await browser.newContext({
    deviceScaleFactor,
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const desktop = await browser.newContext({
    deviceScaleFactor,
    reducedMotion: "reduce",
    viewport: { width: 1120, height: 800 },
  });
  const a = await mobile.newPage(),
    b = await desktop.newPage(),
    visitor = await (await browser.newContext()).newPage();
  const errors = [],
    latest = new Map();
  for (const p of [a, b, visitor]) {
    p.setDefaultTimeout(55000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    p.on("websocket", (ws) =>
      ws.on("framereceived", (m) => {
        const s = JSON.parse(m.payload.toString());
        if (s.phase) latest.set(p, s);
      }),
    );
  }
  const capture = async (p, name) => {
    if (out && !process.env.NO_SHOTS)
      await p.screenshot({ path: `${out}/${name}.png`, scale: "css" });
  };
  await Promise.all([
    a.goto(base),
    b.goto(base),
    visitor.goto(new URL("#ABCDEFGH", base).href),
  ]);
  await b.getByRole("heading", { name: "Open rooms" }).waitFor();
  await visitor.waitForFunction(() => location.hash === "");
  assert.equal(await b.locator("#lobby input").count(), 0, "no code entry");
  await capture(a, "lobby");
  await a.locator("#create").tap();
  await a.locator("#room-name").waitFor();
  const name = await a.locator("#room-name").innerText();
  assert.match(name, /^Till \d+$/);
  assert.equal(new URL(a.url()).hash, "");
  const joinOn = (page) =>
    page.getByRole("button", { name: `Join ${name}`, exact: true });
  await Promise.all([joinOn(b).waitFor(), joinOn(visitor).waitFor()]);
  // Select only the seat the test itself created, even on a busy public server.
  assert.equal(await joinOn(b).getAttribute("data-room-id"), latest.get(a).id);
  await capture(b, "directory");
  await joinOn(b).click();
  await joinOn(visitor).waitFor({ state: "detached" });
  await a.locator('[data-prop="B2"]').tap();
  await a.waitForFunction(
    () =>
      document
        .querySelector('[data-prop="B2"]')
        .getAttribute("aria-pressed") === "true",
  );
  const legendFits = await a.locator("#where").evaluate((node) => {
    const container = node.closest("#stock").getBoundingClientRect(),
      r = node.getBoundingClientRect();
    return {
      fits: r.right <= container.right - 4 && r.width >= 105,
      width: r.width,
      right: r.right,
      edge: container.right,
    };
  });
  assert.ok(
    legendFits.fits,
    "mobile stock legend stays inside the ticket: " +
      JSON.stringify(legendFits),
  );
  const lock = async (p) => {
    if (latest.get(p).phase === "hide")
      await p
        .locator("#lock")
        .tap({ timeout: 4000 })
        .catch((e) => {
          if (latest.get(p).phase === "hide") throw e;
        });
  };
  await lock(a);
  await a.locator("#lookout canvas[data-camera=prop]").waitFor();
  await capture(a, "stock");
  await b.locator("#hunt canvas").waitFor({ state: "visible" });
  // The menu releases the hunter but must not stop the server clock.
  await b.click("#menu");
  const left = latest.get(b).seconds;
  await b.waitForFunction(
    (t) => parseInt(document.getElementById("time").textContent) < t,
    left,
  );
  await b.uncheck("#mouse-look");
  await b.click("#resume");
  await b.locator("#stage").focus();
  await b.keyboard.down("w");
  await b.waitForTimeout(280);
  await b.keyboard.up("w");
  await b.waitForTimeout(330);
  assert.ok(
    latest.get(b).position.z < SHOP.spawn.z - 0.1,
    "hunter actually walked",
  );
  await capture(b, "shop");
  const rect = await b.locator("#stage canvas").boundingBox(),
    camera = new PerspectiveCamera(66, rect.width / rect.height, 0.06, 35);
  const { x, z } = latest.get(b).position;
  camera.position.set(x, SHOP.eye, z);
  camera.rotation.set(-0.095, 0, 0, "YXZ");
  camera.updateMatrixWorld();
  const p = byId("B2"),
    point = new Vector3(p.x, p.base + p.h / 2, p.z).project(camera);
  await b.mouse.click(
    rect.x + (rect.width * (1 + point.x)) / 2,
    rect.y + (rect.height * (1 - point.y)) / 2,
  );
  await b.waitForFunction(
    () => document.querySelector("#verdict").textContent === "Prop spotted!",
  );
  // The two rendering contexts do not paint the receipt in lockstep.
  await a.locator("#result").waitFor();
  assert.match(await a.locator("#reveal").innerText(), /B2/);
  await Promise.all([a.locator("#again").tap(), b.locator("#again").click()]);
  await a.waitForFunction(
    () => document.querySelector("#role").textContent === "Hunter",
  );
  await b.locator('[data-prop="A1"]').click();
  if (latest.get(b).phase === "hide")
    await b
      .locator("#lock")
      .click({ timeout: 4000 })
      .catch((e) => {
        if (latest.get(b).phase === "hide") throw e;
      });
  await b.locator("#lookout canvas[data-camera=prop]").waitFor();
  await a.locator("#hunt canvas").waitFor({ state: "visible" });
  assert.ok(await a.locator("#touchpad").isVisible());
  assert.ok(
    await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "no mobile overflow",
  );
  if (process.env.LONG_QA === "1") {
    await a.waitForFunction(
      () => document.querySelector("#hint").textContent.includes("Noodle bar"),
      null,
      { timeout: 26000 },
    );
  }
  await capture(a, "mobile-shop");
  await b.locator("#leave").click();
  await a.locator("#waiting").waitFor();
  await joinOn(visitor).waitFor();
  await a.locator("#leave").tap();
  await joinOn(visitor).waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      base,
      created: true,
      publicListJoined: true,
      fullRoomHidden: true,
      seatRelisted: true,
      emptyRoomRemoved: true,
      walked: true,
      tagged: "B2",
      rolesSwapped: true,
      bothPropViews: true,
      mobileControls: true,
      meowCaption:
        process.env.LONG_QA === "1" ? "observed" : "covered by unit test",
      disconnectHandled: true,
      consoleErrors: errors,
    }),
  );
} finally {
  await browser.close();
}
