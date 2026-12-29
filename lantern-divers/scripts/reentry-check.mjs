// Observe actual WebGL allocations across dives in one page, with no reloads.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const base = process.env.BASE || "http://127.0.0.1:17951/";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 540, height: 380 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto(base, { waitUntil: "domcontentloaded" });
  await p.locator("#solo").waitFor();
  await p.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype;
    const balance = { Buffer: 0, VertexArray: 0 };
    for (const kind of Object.keys(balance)) {
      for (const action of ["create", "delete"]) {
        const name = action + kind,
          original = gl[name];
        gl[name] = function (...args) {
          const result = original.apply(this, args);
          if (action === "create" && result) balance[kind]++;
          if (action === "delete" && args[0]) balance[kind]--;
          return result;
        };
      }
    }
    window.gpuBalance = () => balance;
  });
  const counts = [];
  for (let visit = 1; visit <= 3; visit++) {
    await p.locator("#solo").click();
    await p.locator("body.dive #stage canvas").waitFor();
    await p.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        ),
    );
    await p.keyboard.press("j");
    await p.locator("#log-map").click();
    await p.locator("#chart[open]").waitFor();
    await p.locator("#song-tab").click();
    await p.locator('[data-site="organ"]').click();
    await p.locator("#waypoint").filter({ hasText: "Rose Organ" }).waitFor();
    // A new bearing can bring new geometry into view. Allow a paint before
    // opening the paper map, where the 3D renderer would otherwise be idle.
    await p.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        ),
    );
    await p.keyboard.press("m");
    if (visit === 2) {
      await p.locator("#course-tab").click();
      await p.locator("#story-route").click();
    } else await p.locator("#clear-route").click();
    await p.locator("#interact").filter({ hasText: "Take request" }).waitFor();
    await p.keyboard.press("j");
    await p.locator("#leave").click();
    await p.locator("#solo").waitFor();
    counts.push(await p.evaluate(() => window.gpuBalance()));
  }
  console.log("Outstanding WebGL objects at shore:", counts);
  assert.ok(
    counts[0].Buffer > 0 && counts[0].VertexArray > 0,
    "measured the live WebGL renderer",
  );
  assert.deepEqual(
    counts[2],
    counts[1],
    "no additional retained GPU resources after a repeat dive",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
