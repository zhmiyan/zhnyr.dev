// Pilot using only the visible landing light and normal inputs, never a seeded result.
import assert from "node:assert/strict";
import manifest from "../package.json" with { type: "json" };
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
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
  ],
});
const errors = [],
  delay = (ms) => new Promise((r) => setTimeout(r, ms));
async function newGame(touch) {
  const p = await browser.newPage({
    viewport: touch
      ? { width: 390, height: 844 }
      : { width: 1050, height: 685 },
    isMobile: touch,
    hasTouch: touch,
    deviceScaleFactor: Number(process.env.QA_DPR || 1),
    reducedMotion: touch ? "reduce" : "no-preference",
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.setDefaultTimeout(32000);
  await p.goto(base, { waitUntil: "domcontentloaded" });
  await p.locator("#starfall").waitFor();
  assert.equal(
    (await p.locator("#revision").innerText()).toLowerCase(),
    `v${manifest.version}`,
  );
  return p;
}
async function shot(p, id) {
  if (out) {
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    await p.screenshot({ path: `${out}/${id}.png` });
  }
}
const phase = (p, state) =>
  p.locator(`#skiff[open][data-phase="${state}"]`).waitFor();
async function run(p, i, touch) {
  const press = async (s) =>
    touch ? p.locator(s).tap() : p.locator(s).click();
  await press("#star-launch");
  await phase(p, "sailing");
  if (i === 0) {
    await press("#star-pulse");
    await p.locator("#star-pulse[aria-disabled=true]").waitFor();
    if (touch) await press("#sky-pause");
    else await p.keyboard.press("Escape");
    await phase(p, "paused");
    const before = await p.locator("#star-tally").textContent();
    if (touch) await p.setViewportSize({ width: 844, height: 390 });
    await delay(360);
    assert.equal(await p.locator("#star-tally").textContent(), before);
    await press("#star-launch");
    await phase(p, "sailing");
  }
  let last = -1,
    lane = 3;
  const deadline = Date.now() + 65000;
  while (Date.now() < deadline) {
    const reading = await p.evaluate(() => {
      const f = document.getElementById("star-landing");
      const rect = f.getBoundingClientRect();
      return [
        document.getElementById("skiff").dataset.phase,
        Number(f.dataset.drop),
        rect.left + rect.width / 2,
        innerHeight * 0.51,
        f.getAttribute("aria-label"),
      ];
    });
    const [mode, index, x, y, label] = reading;
    if (mode !== "sailing") break;
    if (index !== last) {
      if (touch) await p.touchscreen.tap(x, y);
      else if (i === 0) {
        const desired = Number(/lane (\d)/.exec(label)[1]);
        while (lane !== desired) {
          const right = lane < desired;
          await p.keyboard.press(right ? "ArrowRight" : "a");
          lane += right ? 1 : -1;
        }
      } else {
        await p.mouse.move(x, y);
        await p.mouse.down();
        await p.mouse.move(x + 1, y);
        await p.mouse.up();
      }
      last = index;
      if (i === 0 && index === 2)
        await shot(p, touch ? "skiff-landscape" : "shower");
    }
    await delay(60);
  }
  const result = await p.locator("#skiff").getAttribute("data-phase");
  console.log(
    touch ? "touch" : "desktop",
    i + 1,
    result,
    await p.locator("#sky-kicker").textContent(),
  );
  assert.equal(result, "won");
  assert.equal(
    await p
      .locator("#sky-chapters [aria-pressed=true]")
      .getAttribute("data-tide"),
    String(i),
  );
  if (!touch && i === 2) await shot(p, "iris");
}
try {
  const p = await newGame(false);
  await shot(p, "shore");
  await p.locator("#starfall").click();
  await phase(p, "ready");
  assert.equal(await p.locator("#sky-chapters button:disabled").count(), 2);
  await shot(p, "ready");
  for (let i = 0; i < 3; i++) await run(p, i, false);
  await p.locator("#sky-back").click();
  await checkDiveView(p);
  await p.keyboard.press("j");
  await p.locator('#lamp-colors [data-paint="2"][aria-pressed=true]').waitFor();
  await p.locator('[data-paint="1"]').click();
  await p.locator("#leave").click();
  await p.locator("#solo").waitFor();
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.locator("#star-tease").filter({ hasText: "3/3" }).waitFor();
  await p.locator("#solo").click();
  await p.locator("#interact:visible").waitFor();
  await p.keyboard.press("j");
  await p.locator('[data-paint="1"][aria-pressed=true]').waitFor();
  await p.locator("#skiff-launch").click();
  await phase(p, "ready");
  assert.equal(await p.locator("#sky-chapters button:disabled").count(), 0);
  await p.keyboard.press("Escape");
  await p.locator("#skiff:not([open])").waitFor({ state: "attached" });
  await p.keyboard.press("e");
  await p.locator("#waypoint").filter({ hasText: "Ferry bell" }).waitFor();
  await p.keyboard.press("j");
  assert.ok(await p.locator("#skiff-launch").isDisabled());
  await p.close();
  const phone = await newGame(true);
  await phone.locator("#starfall").tap();
  await phase(phone, "ready");
  await phone.locator("#sky-calm").check();
  assert.ok(
    await phone.locator("#skiff").evaluate((el) =>
      [...el.querySelectorAll("button:not([hidden]),#slow-label")]
        .filter((b) => b.getClientRects().length)
        .every((b) => {
          const r = b.getBoundingClientRect();
          return (
            r.width >= 44 &&
            r.height >= 44 &&
            r.left >= 0 &&
            r.right <= innerWidth + 1 &&
            r.bottom <= innerHeight + 1
          );
        }),
    ),
  );
  await shot(phone, "phone");
  await run(phone, 0, true);
  await phone.setViewportSize({ width: 390, height: 844 });
  await phone.locator("#sky-back").tap();
  await checkDiveView(phone, true);
  assert.deepEqual(errors, []);
  console.log(
    "Three tides, keyboard, drag, pulse, pause, rotation, calm pace, independent saves, wardrobe reload and bell handoff passed.",
  );
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
