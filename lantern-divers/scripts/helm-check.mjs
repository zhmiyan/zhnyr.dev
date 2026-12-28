import { chromium } from "playwright";
import assert from "node:assert/strict";
import { checkDiveView } from "./viewport-check.mjs";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const errors = [],
  sent = [];
let quest = null;
try {
  const p = await b.newPage({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 0.74,
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("websocket", (w) => {
    w.on("framesent", ({ payload }) => {
      const { type } = JSON.parse(payload.toString());
      if (type !== "move") sent.push(type);
    });
    w.on("framereceived", ({ payload }) => {
      const s = JSON.parse(payload.toString());
      if (s.phase === "dive") quest = s.quest;
    });
  });
  await p.goto(process.env.BASE || "http://127.0.0.1:17951/", {
    waitUntil: "domcontentloaded",
  });
  await p.locator("#solo").tap();
  await p.locator("body.dive #interact:visible").waitFor();
  const hidden = [];
  for (const [width, height] of [
    [360, 740],
    [320, 568],
    [374, 730],
    [390, 844],
    [412, 835],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    const map = p.locator("#open-map");
    if (!(await map.isVisible())) {
      hidden.push(width);
      continue;
    }
    await checkDiveView(p, true);
  }
  // Sequential HUD actions in the very same frame must send two intents, but
  // the duplicate interaction in that frame must never turn into an extra tap.
  await p.evaluate(() => {
    for (const id of ["pulse", "interact", "interact"])
      document.getElementById(id).click();
  });
  await p.locator("#pulse:disabled").waitFor();
  await p.waitForTimeout(320);
  console.log({ hidden, sent, quest });
  assert.deepEqual(sent, ["solo", "ping", "interact"]);
  assert.equal(quest, "tideglass/bell");
  assert.deepEqual(
    hidden,
    [],
    "all compact dive layouts have a direct map control",
  );
  await p.setViewportSize({ width: 320, height: 568 });
  const tip = p.locator("#steer-tip");
  await tip.filter({ hasText: /stick/i }).waitFor();
  async function approach(label) {
    await p.locator("#face").tap();
    // Use the touch compass for heading, then a held forward stroke.
    await p.keyboard.down("w");
    try {
      await p
        .locator("#interact:visible")
        .filter({ hasText: label })
        .waitFor({ timeout: 10000 });
    } finally {
      await p.keyboard.up("w");
    }
    await p.locator("#interact").tap();
  }
  await approach(/recover/i);
  await p
    .locator("#mission")
    .filter({ hasText: /carrying/i })
    .waitFor();
  for (const [width, height] of [
    [320, 568],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    await checkDiveView(p, true);
    assert.equal(
      await tip.isVisible(),
      true,
      `missing return hint at ${width}: ${await tip.textContent()}`,
    );
    assert.match(await tip.innerText(), /tap.*stick.*home/i);
  }
  await approach(/hand in/i);
  await p
    .locator("#interact")
    .filter({ hasText: /workshop/i })
    .waitFor();
  assert.equal(await tip.isVisible(), false);
  console.log(
    "Touch compass to bell and home, two orientations, workshop unlocked",
  );
  await p.setViewportSize({ width: 320, height: 568 });
  await p.locator("#open-map").tap();
  await p.locator("#chart[open]").waitFor();
  await p.locator("#chart-close").tap();
  await p.locator("#log-toggle").tap();
  await p.locator("#leave").tap();
  await p.locator("#solo").waitFor();
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
