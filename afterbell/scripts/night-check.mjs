import assert from "node:assert/strict";
import { chromium } from "playwright";
// Exercise a real timed loss without a wipe. Only the illustrated view uses a virtual clock.
export async function checkNight(url) {
  const browser = await chromium.launch({
    args: ["--disable-webgl", "--disable-gpu"],
  });
  try {
    return await inspectNight(browser, url);
  } finally {
    await browser.close();
  }
}
async function inspectNight(browser, url) {
  const errors = [];
  const p = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.setDefaultTimeout(10000);
  await p.clock.install({ time: new Date("2026-01-12T08:00:00Z") });
  await p.goto(url);
  await p.locator("#role").selectOption("bellguard");
  await p.selectOption("#rule", "lastcall");
  await p.selectOption("#line", "moonrail");
  await p.clock.pauseAt(new Date("2026-01-12T08:02:00Z"));
  const dims = [
    [320, 568],
    [390, 844],
    [844, 390],
    [940, 620],
    [1280, 720],
  ];
  const issues = [];
  for (const [width, height] of dims) {
    await p.setViewportSize({ width, height });
    await p.clock.runFor(65);
    const m = await p.evaluate(() => {
      const el = document.querySelector("#sheet");
      return [
        el.scrollWidth,
        el.clientWidth,
        ...["#start", "#co-op", "#rule", "#pass-open", "#rush", "#release"].map(
          (sel) =>
            Math.ceil(
              document.querySelector(sel).getBoundingClientRect().bottom,
            ),
        ),
      ];
    });

    if (m[0] > m[1] || m.slice(2).some((y) => y > height))
      issues.push(["menu", width, height, m]);
  }
  await p.selectOption("#line", "mothline");
  await p.locator("#start").dispatchEvent("click");
  await p.waitForSelector("#hud");
  assert.match(
    await p.locator("canvas").getAttribute("aria-label"),
    /Illustrated/,
  );
  for (const [width, height] of dims) {
    await p.setViewportSize({ width, height });
    await p.clock.runFor(40);
    const bad = await p.evaluate(() => {
      const rects = [
        ".task",
        ".ticket",
        "#skill",
        "#pause",
        "#dash",
        "#swat",
        "#stick",
      ].map((sel) => [
        sel,
        document.querySelector(sel).getBoundingClientRect(),
      ]);
      const bad = [];
      for (const [sel, r] of rects) {
        if (
          r.bottom > innerHeight + 1 ||
          r.left < 0 ||
          r.top < 0 ||
          r.right > innerWidth + 1
        )
          bad.push(sel);
        for (const [o, b] of rects)
          if (
            o > sel &&
            r.left < b.right &&
            r.right > b.left &&
            r.top < b.bottom &&
            r.bottom > b.top
          )
            bad.push(sel + "/" + o);
      }
      return bad;
    });
    if (bad.length) issues.push(["HUD", width, height, bad]);
  }

  await p.setViewportSize({ width: 390, height: 844 });
  await p.keyboard.down("j");
  await p.clock.runFor(10000);
  await p.keyboard.press("e");
  await p.clock.runFor(9200);
  assert.match(await p.locator("#night").textContent(), /Last Call · [1-5]s/);
  assert.ok(await p.locator("#night.urgent").count());
  await p.clock.runFor(5100);
  await p.keyboard.up("j");
  assert.match(await p.locator("#subtitle").innerText(), /tram left/i);
  assert.equal(
    await p.evaluate(() => localStorage.getItem("afterbell:score:mothline")),
    null,
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(issues, []);
  await p.context().close();
  return { viewports: dims.length, timedLoss: true };
}
