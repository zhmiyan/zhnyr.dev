// The solo route uses the same bearings and playable keys as a new diver.
// No writes to the save, scene or socket. Optional QA_OUTPUT captures the viewport.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { instruments, well } from "../content/soundings.js";
import { checkDiveView } from "./viewport-check.mjs";
const base = process.env.BASE || "http://127.0.0.1:17951/";
const out = process.env.QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const errors = [];
const p = await b.newPage({
  viewport: out ? { width: 960, height: 600 } : { width: 640, height: 410 },
});
p.setDefaultTimeout(24000);
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const key = (k) => p.keyboard.press(k);
const at = (sel) => p.locator(sel);
async function shot(name) {
  if (!out) return;
  await p.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      ),
  );
  await p.screenshot({
    path: `${out}/${name}.png`,
    fullPage: false,
    timeout: 35000,
  });
}
// Reading a map should not compete with a continuous 3D render loop on a
// phone. Observe real WebGL submissions, without changing any game state.
async function checkReading(p, reading = true) {
  const draws = await p.evaluate(async () => {
    const gl = document.querySelector("#stage canvas").getContext("webgl2");
    const original = gl.drawElements;
    let submissions = 0;
    gl.drawElements = function (...args) {
      submissions++;
      return original.apply(this, args);
    };
    try {
      const tick = () => new Promise((done) => requestAnimationFrame(done));
      await tick();
      await tick();
      submissions = 0;
      for (let i = 0; i < 6; i++) await tick();
      return submissions;
    } finally {
      delete gl.drawElements;
    }
  });
  if (reading)
    assert.equal(
      draws,
      0,
      "a still map or logbook should not keep drawing the 3D reef",
    );
  else
    assert.ok(
      draws > 0,
      "the world should render again immediately after closing the map",
    );
}
async function swim(site) {
  const arrival =
    site === well
      ? '#interact[data-action="sing"]:visible'
      : '#pulse:enabled:has-text("Record")';
  await at("#waypoint").filter({ hasText: site.name }).waitFor();
  await key("r");
  await p.keyboard.down("w");
  try {
    await at(arrival).waitFor({ timeout: 15000 });
  } finally {
    await p.keyboard.up("w");
  }
  await at(arrival).waitFor({ timeout: 3000 });
  console.log(
    "Reached:",
    await at("#waypoint").innerText(),
    await at("#air").innerText(),
  );
}
async function play() {
  await at("#chorus[open]").waitFor();
  await at("#show-notes").click();
  for (const [index, site] of instruments.entries()) {
    await at("#verse-title").filter({ hasText: site.name }).waitFor();
    await at('[data-note="1"]:enabled').waitFor();
    const notes = await at("#phrase-slots span").allTextContents();
    assert.deepEqual(notes, site.call.map(String));
    if (!index) {
      await key(String((site.call[0] % 3) + 1));
      assert.match(await at("#phrase").innerText(), /again/i);
      await at("#repeat-call").click();
      await at('[data-note="1"]:enabled').waitFor();
      await shot("verse");
    }
    // A clicked note has keyboard focus. Starting the next preview used to
    // disable it and strand number-key events outside the dialog.
    if (index === 0) {
      for (const n of notes) await at(`[data-note="${n}"]`).click();
    } else {
      await key(notes[0]);
      assert.equal(
        await at("#phrase-slots .hit").count(),
        1,
        "number keys work after a clicked verse",
      );
      for (const n of notes.slice(1)) await key(n);
    }
  }
  await at("#chorus").waitFor({ state: "hidden" });
  await at("#interact").filter({ hasText: "Play encore" }).waitFor();
  await shot("reunion");
}
try {
  await p.goto(base, { waitUntil: "domcontentloaded" });
  await at("#whalesong").waitFor();
  console.log(
    p.url(),
    await at('script[type="module"][src]').first().getAttribute("src"),
  );
  assert.equal(await at("#stage canvas").count(), 0);
  await shot("shore");
  await at("#whalesong").click();
  await checkDiveView(p);
  await key("m");
  await at("#chart[open]").waitFor();
  assert.ok(await at('[data-site="well"]').isDisabled());
  assert.equal(
    await at("#face").isVisible(),
    false,
    "the chart should not clip the underlying compass",
  );
  assert.ok(
    await at("#chart-air").isVisible(),
    "air stays visible on the chart",
  );
  await shot("map");
  await checkReading(p);
  await key("m");
  await at("#chart").waitFor({ state: "hidden" });
  await checkReading(p, false);
  for (const [i, a] of instruments.entries()) {
    await swim(a);
    assert.equal(await at("#pulse-label").innerText(), "Record");
    await shot(a.id);
    await key("f");
    await at("#mission")
      .filter({ hasText: `${i + 1}/${instruments.length}` })
      .waitFor({ timeout: 6500 });
  }
  await swim(well);
  await key("j");
  await at("#sound").click();
  assert.equal(await at("#sound").getAttribute("aria-pressed"), "false");
  await key("j");
  await at("#logbook").waitFor({ state: "hidden" });
  await key("e");
  await at("#chorus[open]").waitFor();
  await key("Escape");
  await at("#chorus").waitFor({ state: "hidden" });
  await key("e");
  await play();
  await key("m");
  await at("#closet").waitFor();
  assert.equal(
    await at('[data-coat="0"]').getAttribute("aria-pressed"),
    "true",
  );
  await at('[data-coat="-1"]').click();
  await p.reload({ waitUntil: "domcontentloaded" });
  await at("#solo").waitFor();
  assert.equal(await at("#sound-shore").getAttribute("aria-pressed"), "false");
  await at("#solo").click();
  await checkDiveView(p);
  await at("#open-map").click();
  await at("#closet").waitFor();
  assert.match(await at("#song-count").innerText(), /3\/3/);
  assert.equal(
    await at('[data-coat="-1"]').getAttribute("aria-pressed"),
    "true",
  );
  await at('[data-coat="0"]').click();
  await key("Escape");
  await at("#chart").waitFor({ state: "hidden" });
  assert.equal(await at("#interact").innerText(), "Take request");
  await shot("companion");
  await key("j");
  await at("#logbook[open]").waitFor();
  await checkReading(p);
  await at("#leave").click();
  await at("#solo").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Whalesong: 3 recordings, mistake, replay, 3 verses, companion, reload, toggle and return to normal quests passed.",
  );
} catch (err) {
  console.error(
    "At failure:",
    await p
      .evaluate(() =>
        [
          "mission",
          "waypoint",
          "pulse-label",
          "air",
          "verse-title",
          "phrase",
          "notice",
          "loading",
        ].map((k) => document.getElementById(k)?.textContent),
      )
      .catch(() => []),
    errors,
  );
  throw err;
} finally {
  await b.close();
}
