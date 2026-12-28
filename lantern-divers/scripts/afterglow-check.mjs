// Real controls and room positions. Never seed an album or write to a socket.
import assert from "node:assert/strict";
import { mkdir, stat, writeFile, readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { subjects } from "../shared/afterglow.js";
import { dist } from "../shared/world.js";
import { checkDiveView } from "./viewport-check.mjs";
const base = process.env.BASE || "http://127.0.0.1:17951/";
const out = process.env.QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({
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
  rooms = new Map();
async function player(viewport, touch = false) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: Number(process.env.QA_DPR || 1),
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: touch ? "reduce" : "no-preference",
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(32000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("websocket", (ws) =>
    ws.on("framereceived", ({ payload }) => {
      const m = JSON.parse(payload.toString());
      if (m.phase) rooms.set(p, m);
      else if (m.type === "motion" && rooms.has(p))
        Object.assign(rooms.get(p), { crew: m.crew, beacon: m.beacon });
    }),
  );
  await p.goto(base, { waitUntil: "domcontentloaded" });
  await p.locator("#afterglow").waitFor();
  console.log(
    base,
    await p.locator('script[type="module"][src]').first().getAttribute("src"),
  );
  return p;
}
const me = (p) => rooms.get(p).crew.find((a) => a.slot === rooms.get(p).you);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shutter = (p, n = 3) => p.locator(`#finder[data-stars="${n}"]`);
const plate = (p, id) =>
  p.evaluate((id) => {
    const v = JSON.parse(
      localStorage.getItem("lantern-divers/afterglow-v1/" + id),
    );
    if (!v) return null;
    const { image, ...meta } = v;
    return { ...meta, length: image.length };
  }, id);
async function capture(p, id) {
  if (!out) return;
  await p.screenshot({
    path: `${out}/${id}.png`,
    fullPage: false,
    timeout: 32000,
  });
}
async function controls(p, touch = false) {
  await checkDiveView(p, touch);
  for (const sel of ["#camera", "#open-album", "#zoom", "#shutter"]) {
    const ok = await p.locator(sel).evaluate((b) => {
      const r = b.getBoundingClientRect();
      return (
        r.width >= 44 &&
        r.height >= 44 &&
        r.left >= 0 &&
        r.top >= 0 &&
        r.bottom <= innerHeight + 1 &&
        r.right <= innerWidth + 1 &&
        b.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        )
      );
    });
    assert.ok(ok, sel + " on screen and easy to tap");
  }
}
// The compass sometimes gives a turn around a solid before it names the
// creature. Re-aim when the next leg opens. Stop within good portrait range.
async function approach(p, subject) {
  const sight = p.locator("#waypoint");
  const label = () => sight.evaluate((el) => el.textContent.split(" · ")[0]);
  let leg = await label();
  await p.keyboard.press("r");
  await p.keyboard.down("w");
  const end = Date.now() + 24000;
  try {
    while (dist(me(p).pos, subject.at) > 4.7) {
      const next = await label();
      if (next !== leg) {
        leg = next;
        await p.keyboard.press("r");
      }
      if (Date.now() > end)
        throw Error(`stopped at ${me(p).pos} for ${subject.name}: ${leg}`);
      await wait(45);
    }
  } finally {
    await p.keyboard.up("w");
  }
  await wait(310);
  await p.keyboard.press("r");
  console.log(
    subject.name,
    dist(me(p).pos, subject.at).toFixed(2) + " m",
    me(p).air + "% air",
  );
  await p.locator("#focus-name").filter({ hasText: subject.name }).waitFor();
  await shutter(p, 2).waitFor({ timeout: 7000 });
}
async function pulse(p) {
  await p.locator("#pulse:enabled").waitFor();
  await p.keyboard.press("f");
  try {
    await shutter(p).waitFor({ timeout: 6500 });
  } catch (e) {
    console.error(
      "After pulse",
      me(p).pos,
      rooms.get(p).beacon?.at,
      await p.locator("#meter").innerText(),
    );
    throw e;
  }
}
async function original(p, id) {
  const raw = await p.evaluate(
    (key) =>
      JSON.parse(
        localStorage.getItem("lantern-divers/afterglow-v1/" + key),
      ).image.split(",")[1],
    id,
  );
  const waitForFile = p.waitForEvent("download");
  await p.locator("#album .ag-original").click();
  const file = await waitForFile;
  assert.equal(file.suggestedFilename(), `afterglow-${id}-original.jpg`);
  assert.ok(
    (await readFile(await file.path())).equals(Buffer.from(raw, "base64")),
    "unedited JPEG bytes",
  );
  return raw;
}
async function solo() {
  const p = await player(
    out ? { width: 1060, height: 690 } : { width: 740, height: 490 },
  );
  await capture(p, "shore");
  await p.locator("#afterglow").click();
  await p.locator("#finder").waitFor();
  await controls(p);
  assert.equal(await p.locator("#interact").isVisible(), false);
  await p.keyboard.press("e");
  await p.locator("#result").filter({ hasText: "postcard" }).waitFor();
  assert.equal((await plate(p, "postcard")).stars, 0);
  assert.equal(await plate(p, "puffer"), null);
  assert.equal(rooms.get(p).quest, null);
  for (const [i, a] of subjects.entries()) {
    await approach(p, a);
    if (i === 1 && out) await capture(p, "finder");
    if (!i) {
      await p.keyboard.press("z");
      await p.locator('#zoom[aria-pressed="true"]').waitFor();
      await p.keyboard.press("e");
      await p.locator("#result").filter({ hasText: a.name }).waitFor();
      assert.equal((await plate(p, a.id)).stars, 2);
      await p.locator("#open-album").click();
      await p.locator("#album[open]").waitFor();
      const raw = await original(p, a.id);
      const protect = p.locator("#album .ag-protect");
      await protect.click();
      assert.equal(await protect.getAttribute("aria-pressed"), "true");
      // A tie at wide angle must become a postcard, without replacing
      // the original close-up. A later three-star shot can still improve it.
      await p.locator(`[data-track-photo="${a.id}"]`).click();
      await shutter(p, 2).waitFor();
      await wait(520);
      await p.keyboard.press("e");
      await p.locator("#next-print").filter({ hasText: "Best kept" }).waitFor();
      const preserved = await p.evaluate(
        ([id, raw]) => {
          const saved = (key) =>
            JSON.parse(
              localStorage.getItem("lantern-divers/afterglow-v1/" + key),
            );
          return (
            saved(id).protected &&
            saved(id).image.endsWith(raw) &&
            saved("postcard").image === document.getElementById("proof").src &&
            !saved("postcard").image.endsWith(raw)
          );
        },
        [a.id, raw],
      );
      assert.ok(
        preserved,
        "protected original survives, tied retake rolls to the postcard",
      );
      await p.keyboard.press("b");
      await p.locator(`[data-photo="${a.id}"]`).click();
      assert.equal(await protect.getAttribute("aria-pressed"), "true");
      await p.locator(`[data-track-photo="${a.id}"]`).click();
      await p.locator("#waypoint").filter({ hasText: a.name }).waitFor();
      await p.keyboard.press("z");
    }
    await pulse(p);
    // Take the in-game exposure first. A software-rendered viewport screenshot
    // can itself take longer than the entire eight-second glow window.
    await wait(280);
    await p.keyboard.press("e");
    await p.locator("#print").waitFor();
    const stored = await plate(p, a.id);
    assert.equal(stored.stars, 3);
    if (i === 0) {
      assert.equal(
        await p.locator("#zoom").getAttribute("aria-pressed"),
        "false",
        "a new animal starts at wide angle",
      );
      await p.locator("#range-readout").filter({ hasText: /m/ }).waitFor();
    }
    assert.ok(stored.length > 3000 && stored.length <= 320000);
    if (out) {
      const data = await p.evaluate(
        (id) =>
          JSON.parse(
            localStorage.getItem("lantern-divers/afterglow-v1/" + id),
          ).image.split(",")[1],
        a.id,
      );
      await writeFile(`${out}/${a.id}.jpg`, Buffer.from(data, "base64"));
    }
    if (i === 2)
      assert.match(await p.locator("#result").innerText(), /dragon/i);
  }
  assert.match(await p.locator("#result").innerText(), /wake/i);
  await p.keyboard.press("b");
  await p.locator("#album[open]").waitFor();
  await capture(p, "album");
  const wake = p.locator("#album .ag-wake");
  assert.equal(await wake.getAttribute("aria-pressed"), "true");
  await wake.click();
  assert.equal(await wake.getAttribute("aria-pressed"), "false");
  await wake.click();
  const dl = p.waitForEvent("download");
  await p
    .locator("#album")
    .getByText(/Download/i)
    .first()
    .click();
  const download = await dl;
  assert.equal(download.suggestedFilename(), "afterglow-dragon.jpg");
  assert.ok((await stat(await download.path())).size > 5000);
  if (out) await download.saveAs(`${out}/${download.suggestedFilename()}`);
  await p.keyboard.press("Escape");
  await p.keyboard.press("v");
  await p.locator("#finder").waitFor({ state: "hidden" });
  await p.keyboard.press("r");
  await p.keyboard.down("w");
  await wait(850);
  await capture(p, "wake");
  await p.keyboard.up("w");
  await p.keyboard.press("j");
  await p.locator("#leave").click();
  await p.locator("#solo").waitFor();
  await p.reload({ waitUntil: "domcontentloaded", timeout: 40000 });
  await p.locator("#film-tease").filter({ hasText: "4/4" }).waitFor();
  await p.locator("#shore-album").click();
  await p.locator("#album[open]").waitFor();
  assert.equal(await p.locator("#stage canvas").count(), 0);
  assert.equal(await wake.getAttribute("aria-pressed"), "true");
  await p.keyboard.press("Escape");
  await p.locator("#solo").click();
  await p.locator("#interact:visible").waitFor();
  // The offer and the accepted chapter both display Mina's title. Only
  // the actual bearing (mooring -> bell) proves the room has answered.
  assert.equal(rooms.get(p).quest, null);
  assert.match(await p.locator("#mission").textContent(), /bell/i);
  assert.doesNotMatch(await p.locator("#waypoint").textContent(), /bell/i);
  await p.keyboard.press("e");
  await p
    .locator("#waypoint")
    .filter({ hasText: /Ferry bell/i })
    .waitFor();
  assert.equal(rooms.get(p).quest, "tideglass/bell");
  await p.keyboard.press("v");
  await p.keyboard.press("b");
  await p.locator("#album[open]").waitFor();
  assert.equal(await p.locator("#album [data-track-photo]:enabled").count(), 0);
  await p.keyboard.press("b");
  await p.keyboard.press("v");
  assert.equal(rooms.get(p).quest, "tideglass/bell");
  assert.equal(rooms.get(p).profile.pearls, 0);
  console.log(
    "Afterglow: exact JPEG, protected tie, postcard, zoom, retake, four three-star frames, rare reveal, export, wake and saved album; original requests intact.",
  );
}
async function crew() {
  const phone = await player({ width: 390, height: 844 }, true),
    buddy = await player({ width: 550, height: 370 });
  await phone.bringToFront();
  await phone.locator("#create").tap();
  await phone.locator("#waiting").waitFor();
  const boat = rooms.get(phone).id;
  await buddy.bringToFront();
  await buddy.locator(`[data-room-id="${boat}"]`).click();
  await buddy.locator("#waiting").waitFor();
  await phone.bringToFront();
  await phone.locator("#launch:enabled").tap({ timeout: 55000 });
  await Promise.all(
    [phone, buddy].map(async (p) => {
      await p.locator("body.dive #stage canvas").waitFor();
      assert.equal(rooms.get(p).id, boat);
      assert.equal(rooms.get(p).crew.length, 2);
    }),
  );
  await phone.locator("#camera").tap();
  await phone.locator("#open-album").tap();
  await phone.locator("#album[open]").waitFor();
  await capture(phone, "phone-book");
  await phone.locator('[data-track-photo="puffer"]').tap();
  await controls(phone, true);
  await phone.locator("#face").tap();
  const dev = await phone.context().newCDPSession(phone);
  const r = await phone.locator("#stick").boundingBox();
  const finger = { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 1 };
  const touch = (type, ...touchPoints) =>
    dev.send("Input.dispatchTouchEvent", { type, touchPoints });
  await touch("touchStart", finger);
  await touch("touchMove", { ...finger, y: finger.y - 11 });
  try {
    const end = Date.now() + 17000;
    while (dist(me(phone).pos, subjects[0].at) > 4.95) {
      assert.ok(Date.now() < end, "thumb stroke reaches the puffer");
      await wait(45);
    }
  } finally {
    await touch("touchEnd");
  }
  await wait(390);
  console.log(
    "Stick stopped at",
    dist(me(phone).pos, subjects[0].at).toFixed(1),
    "m",
  );
  await phone.locator("#face").tap();
  await shutter(phone, 2).waitFor();
  await phone.setViewportSize({ width: 844, height: 390 });
  await controls(phone, true);
  await shutter(phone, 2).waitFor();
  await capture(phone, "rotated");
  await buddy.bringToFront();
  await buddy.keyboard.press("b");
  await buddy.locator('[data-track-photo="puffer"]').click();
  await approach(buddy, subjects[0]);
  await buddy.keyboard.press("f");
  await phone.bringToFront();
  await phone
    .locator("#focus-tip")
    .filter({ hasText: /Crew light/ })
    .waitFor({ timeout: 7000 });
  await phone.locator("#shutter").tap();
  await phone.locator("#print").waitFor();
  const shot = await plate(phone, "puffer");
  assert.ok(shot.lit && shot.crew);
  assert.equal(shot.stars, 3);
  assert.equal(await plate(buddy, "puffer"), null);
  await phone.setViewportSize({ width: 390, height: 844 });
  await controls(phone, true);
  await phone.locator("#open-album").tap();
  await phone.locator("#album[open]").waitFor();
  await phone.locator("#album .ag-protect").tap();
  assert.equal((await plate(phone, "puffer")).protected, true);
  await original(phone, "puffer");
  await capture(phone, "phone-photo");
  await buddy.close();
  await phone.keyboard.press("Escape");
  await phone.locator("#camera").tap();
  await phone.locator("#log-toggle").tap();
  await phone.locator("#crew-status").filter({ hasNotText: "D2" }).waitFor();
  assert.equal(rooms.get(phone).id, boat);
  console.log(
    "Afterglow crew: real touch swim, rotation, teammate beacon lit a personal three-star shot, independent albums and survivor room.",
  );
}
try {
  if (process.env.PHOTO_CREW) await crew();
  else await solo();
  assert.deepEqual(errors, []);
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
