// Follow the displayed bearings, not the creatures' world coordinates.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { wildlife } from "../shared/lantern.js";
import { checkDiveView } from "./viewport-check.mjs";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(30000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  let pulses = 0;
  p.on("websocket", (ws) =>
    ws.on("framesent", ({ payload }) => {
      if (JSON.parse(payload.toString()).type === "ping") pulses++;
    }),
  );
  const c = await p.context().newCDPSession(p);
  const touch = (type, ...touchPoints) =>
    c.send("Input.dispatchTouchEvent", { type, touchPoints });
  async function thumb(selector, id) {
    const r = await p.locator(selector).boundingBox();
    return {
      id,
      x: r.x + r.width / 2,
      y: r.y + r.height / 2,
      radiusX: 4,
      radiusY: 4,
    };
  }
  async function dive() {
    await p.locator("#solo").tap();
    await checkDiveView(p, true);
  }
  async function guide() {
    await p.locator("#log-toggle").tap();
    if (!(await p.locator("#atlas").evaluate((el) => el.open)))
      await p.locator("#atlas-count").tap();
    await p.locator("#species").waitFor();
  }
  await p.goto(process.env.BASE || "http://127.0.0.1:17951/");
  await dive();
  for (const [i, a] of wildlife.entries()) {
    if (i === 1) {
      await p.setViewportSize({ width: 844, height: 390 });
      await checkDiveView(p, true);
    }
    await guide();
    await p.locator(`[data-track="${a.id}"]`).tap();
    await p.locator("#logbook").waitFor({ state: "hidden" });
    const stick = await thumb("#stick", 1),
      // Leave time to press Chart even on a software-rendered phone.
      forward = { ...stick, y: stick.y - 11 };
    const swim = async () => {
      await touch("touchStart", stick);
      await touch("touchMove", forward);
    };
    const waypoint = p.locator("#waypoint");
    if ((await waypoint.innerText()).includes("Clear passage")) {
      const mission = p.locator("#mission");
      assert.ok(
        (await mission.isVisible()) &&
          (await mission.innerText()).includes(a.name),
        "the detour still names the animal being tracked",
      );
      await swim();
      await waypoint.filter({ hasText: a.name }).waitFor({ timeout: 22000 });
      await touch("touchStart", forward, await thumb("#face", 2));
      await touch("touchEnd");
    }
    assert.ok((await waypoint.innerText()).includes(a.name));
    await swim();
    await p
      .locator('#pulse[data-near="true"]:enabled')
      .waitFor({ timeout: 26000 });
    await touch("touchStart", forward, await thumb("#pulse", 2));
    // Neither finger has lifted. Check the real room echo, not a local flash.
    await p.waitForFunction(
      (n) =>
        document.querySelector("#atlas-count").textContent.includes(`${n}/`) &&
        document.querySelector("#pulse").disabled,
      i + 1,
      { timeout: 5000, polling: 50 },
    );
    await touch("touchEnd");
    assert.equal(pulses, i + 1, "one beacon per two-thumb press");
    console.log("Charted on the move:", a.name);
  }
  await p.reload({ waitUntil: "domcontentloaded" });
  await dive();
  await guide();
  const n = wildlife.length;
  assert.ok(
    (await p.locator("#atlas-count").innerText()).includes(`${n}/${n}`),
  );
  const notes = await p.locator("#species").innerText();
  for (const a of wildlife) {
    assert.ok(notes.includes(a.note), a.name);
    assert.equal(
      await p
        .getByRole("button", { name: `Track ${a.name}`, exact: true })
        .count(),
      1,
    );
  }
  await p
    .getByRole("button", { name: `Track ${wildlife[0].name}`, exact: true })
    .tap();
  await p.locator("#mission").filter({ hasText: "charted" }).waitFor();
  // At the dock a second finger can also accept a request without lifting the first.
  const held = await thumb("#stick", 1);
  await touch("touchStart", held);
  await touch("touchStart", held, await thumb("#interact", 2));
  await p
    .locator("#waypoint")
    .filter({ hasText: /bell/i })
    .waitFor({ timeout: 5000 });
  await touch("touchEnd");
  await p.locator("#log-toggle").tap();
  await p.locator("#leave").tap();
  await p.locator("#solo").waitFor();
  assert.deepEqual(errors, []);
  console.log("Restored all notes after reload; no browser errors.");
} finally {
  await browser.close();
}
