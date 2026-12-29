// Advance only match time; browser input, GPU and animation frames stay real.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const base = process.env.BASE || "http://127.0.0.1:17931/",
  out = process.env.QA_OUTPUT;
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
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: Number(process.env.QA_DPR || 1),
  });
  const errors = [];
  page.setDefaultTimeout(55000);
  page.on("websocket", () => errors.push("socket in solo"));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.addInitScript(() => {
    window.matchTime = 0;
    performance.now = () => window.matchTime;
  });
  const tap = (id) => page.tap(id),
    wait = (selector) => page.locator(selector).first().waitFor(),
    capture = (name) =>
      out && page.screenshot({ path: `${out}/${name}.png`, scale: "css" });
  const step = async (ms) =>
    page.evaluate((t) => {
      window.matchTime += t;
    }, ms);
  const check = async () => {
    const v = await page.evaluate(() => {
      const buttons = [
        ...document.querySelectorAll("#stock button,#leave,#prop-menu"),
      ].filter((b) => b.offsetWidth);
      const fail = buttons.filter((b) => {
        const r = b.getBoundingClientRect();
        return (
          r.left < 0 ||
          r.right > innerWidth + 0.5 ||
          r.top < 0 ||
          r.bottom > innerHeight + 0.5 ||
          Math.min(r.width, r.height) < 43.98 ||
          !b.contains(
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
          )
        );
      });
      return {
        width: innerWidth,
        height: innerHeight,
        overflow: document.documentElement.scrollWidth - innerWidth,
        bad: fail.map((b) => b.id || b.textContent),
        canvas: document.querySelector("#lookout>canvas").clientHeight,
      };
    });
    console.log(v);
    assert.deepEqual(v.bad, []);
    assert.equal(v.overflow, 0);
    assert.ok(v.canvas >= 155);
  };
  if (process.env.SHELF) {
    await page.goto(process.env.SHELF);
    await page.locator('a[href="/night-shift/"]').first().tap();
    await page.waitForURL((u) => u.pathname === "/night-shift/");
  } else await page.goto(base);
  assert.match(await page.innerText("#lobby"), /v1\.1\.0/i);
  await capture("map-picker");
  for (const map of process.env.MAP
    ? [process.env.MAP]
    : ["lantern", "polar", "mart"]) {
    await tap(`[data-map="${map}"]`);
    await tap("#hide-solo");
    await wait("#lookout>canvas[data-camera=prop]");
    const p = map === "lantern" ? "A4" : map === "polar" ? "C3" : "B2";
    await tap(`[data-prop="${p}"]`);
    await wait(`#lookout>canvas[data-prop="${p}"]`);
    await check();
    await tap("#lock");
    await wait("#bluff");
    await step(300);
    await page.waitForFunction(
      () =>
        document.querySelector("#danger").textContent.includes("Miso") ||
        document.querySelector("#danger").classList.contains("hot"),
    );
    await capture(`${map}-touch`);
    await tap("#bluff");
    await tap('[data-prop="B4"]');
    assert.ok((await page.innerText("#where")).includes(p));
    await wait("#bluff:disabled");
    await step(900);
    await tap('[data-prop="C1"]');
    await wait('[data-prop="C1"][aria-pressed=true]');
    await tap("#prop-menu");
    const left = await page.innerText("#time");
    await step(100000);
    await tap("#resume");
    assert.equal(await page.innerText("#time"), left);
    await tap("#camera");
    await wait("#lookout>canvas[data-camera=eyes]");
    await page.setViewportSize({ width: 844, height: 390 });
    await check();
    await tap("#camera");
    await wait("#lookout>canvas[data-camera=prop]");
    await capture(`${map}-wide`);
    await step(61000);
    await wait("#result");
    console.log(map, await page.innerText("#verdict"));
    await tap("#again");
    await wait("#lock");
    await page.setViewportSize({ width: 320, height: 568 });
    await check();
    await tap("#leave");
    await wait("#lobby");
    await page.setViewportSize({ width: 390, height: 844 });
  }
  assert.deepEqual(errors, []);
  console.log({
    base,
    hideSolo: true,
    bluff: true,
    hop: true,
    pause: true,
    rotation: true,
    replay: true,
    errors,
  });
} finally {
  await browser.close();
}
