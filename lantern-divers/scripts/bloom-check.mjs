// Observe only room output; use the diver's actual buttons and aiming controls.
import assert from "node:assert/strict";
import manifest from "../package.json" with { type: "json" };
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { spring, beds } from "../shared/bloom.js";
import { dist } from "../shared/world.js";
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
    "--disable-renderer-backgrounding",
    "--disable-background-timer-throttling",
  ],
});
const rooms = new Map(),
  errors = [],
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function diver(width, height, touch = false) {
  const p = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: Number(process.env.QA_DPR || 1),
    reducedMotion: touch ? "reduce" : "no-preference",
  });
  p.setDefaultTimeout(32000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("websocket", (ws) =>
    ws.on("framereceived", ({ payload }) => {
      const s = JSON.parse(payload.toString());
      if (s.phase) rooms.set(p, s);
      else if (s.type === "motion" && rooms.has(p))
        Object.assign(rooms.get(p), {
          crew: s.crew,
          beacon: s.beacon,
          now: s.now,
        });
    }),
  );
  await p.goto(base, { waitUntil: "domcontentloaded" });
  await p.locator("#bloomtide").waitFor();
  assert.equal(
    (await p.locator("#revision").textContent()).toLowerCase(),
    `v${manifest.version}`,
  );
  console.log(
    base,
    await p.locator("script[type=module][src]").getAttribute("src"),
  );
  return p;
}
const me = (p) => rooms.get(p).crew.find((m) => m.slot === rooms.get(p).you);
const journal = (p) =>
  p.evaluate(() =>
    JSON.parse(
      localStorage.getItem("lantern-divers/bloomtide-v1") || '{"ids":[]}',
    ),
  );
async function shot(p, id) {
  if (out) {
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    await p.screenshot({ path: `${out}/${id}.png`, fullPage: false });
  }
}
const named = (p, name) =>
  p.locator("#waypoint").filter({ hasText: name }).waitFor({ timeout: 12000 });
async function swim(p, at, range) {
  await p.keyboard.press("r");
  const end = Date.now() + 21000;
  await p.keyboard.down("w");
  try {
    while (dist(me(p).pos, at) > range) {
      if (Date.now() > end)
        throw Error(
          `Stopped at ${me(p).pos}, target ${at}, ${await p.locator("#waypoint").innerText()}`,
        );
      await wait(35);
    }
  } finally {
    await p.keyboard.up("w");
  }
  await wait(290);
}
async function signal(p, word, phone = false) {
  const b = p
    .locator("#pulse[data-near=true]:enabled")
    .filter({ hasText: word });
  await b.waitFor({ timeout: 10000 });
  if (phone) await b.tap();
  else await p.keyboard.press("f");
  await p.locator("#pulse:disabled").waitFor({ timeout: 6000 });
  assert.equal(rooms.get(p).beacon?.by, rooms.get(p).you);
}
async function planted(p, n) {
  await p.waitForFunction(
    (n) =>
      JSON.parse(
        localStorage.getItem("lantern-divers/bloomtide-v1") || '{"ids":[]}',
      ).ids.length === n,
    n,
    { timeout: 8000 },
  );
  assert.equal(rooms.get(p).profile.pearls, 0);
  assert.equal(rooms.get(p).quest, null);
  console.log("Restored", n, me(p).pos, me(p).air + "% air");
}
async function solo() {
  const p = await diver(out ? 1000 : 740, out ? 685 : 510);
  await shot(p, "shore");
  await p.locator("#bloomtide").click();
  await named(p, spring.name);
  await checkDiveView(p);
  assert.ok(!(await p.locator("#interact").isVisible()));
  await swim(p, spring.at, 2.9);
  await shot(p, "sun-cup");
  // In a still submerged room, air ticks but the chart geometry stays put.
  await p.keyboard.press("m");
  await p.locator("#garden-sheet").waitFor();
  const counter = await p.evaluate(async () => {
    const c = document.getElementById("bathymetry").getContext("2d"),
      original = c.fillRect;
    const air = () => document.getElementById("chart-air").innerText;
    let draws = 0;
    c.fillRect = function (...args) {
      if (args[2] === 320 && args[3] === 372) draws++;
      return original.apply(this, args);
    };
    const start = air();
    try {
      await new Promise((r) => setTimeout(r, 2100));
      return { draws, start, end: air() };
    } finally {
      delete c.fillRect;
    }
  });
  console.log("Stationary chart", counter);
  assert.notEqual(counter.start, counter.end);
  assert.equal(counter.draws, 0);
  await p.keyboard.press("m");
  // Turn on a voluntary air detour. Selecting a new route must end it.
  await p.keyboard.press("h");
  await p.locator("#air-route[aria-pressed=true]").waitFor();
  await p.keyboard.press("m");
  await p.locator("#garden-sheet").waitFor();
  await p.locator("[data-bed=ember]").click();
  await named(p, spring.name);
  assert.equal(
    await p.locator("#air-route").getAttribute("aria-pressed"),
    "false",
  );
  for (const [i, a] of beds.entries()) {
    await signal(p, "Gather");
    await named(p, a.name);
    await p.locator("#mission").filter({ hasText: "CARRYING" }).waitFor();
    if (i === 0) {
      await p.keyboard.press("r");
      await shot(p, "carrying");
    }
    await swim(p, a.at, 2.12);
    await planted(p, i + 1);
    assert.ok((await journal(p)).ids.includes(a.id));
    if (out) {
      await wait(1050);
      await shot(p, a.id);
    }
  }
  await p.keyboard.press("m");
  await p.locator("#garden-sheet").waitFor();
  await shot(p, "garden-map");
  const lights = p.locator("#bloom-lights");
  assert.equal(await lights.getAttribute("aria-pressed"), "true");
  await lights.click();
  await p.keyboard.press("Escape");
  await p.keyboard.press("j");
  await p.locator("#leave").click();
  await p.locator("#lobby").waitFor();
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.locator("#bloom-total").filter({ hasText: "3/3" }).waitFor();
  await p.locator("#solo").click();
  await p.locator("#interact:visible").waitFor();
  await p.keyboard.press("m");
  await lights.waitFor();
  assert.equal(await lights.getAttribute("aria-pressed"), "false");
  await lights.click();
  assert.equal((await journal(p)).lights, true);
  await p.locator("#net-tab").click();
  await p.locator("[data-net=saffron]").click();
  await named(p, "Bell buoy");
  await p.keyboard.press("m");
  await p.locator("#song-tab").click();
  await p.locator("[data-site=organ]").click();
  await named(p, "Rose Organ");
  console.log(
    "Three gardens, usable detour cancellation, lights toggle + reload, Ghost Nets and Whalesong handoffs",
  );
}
async function crew() {
  const host = await diver(390, 844, true),
    mate = await diver(620, 420);
  await host.bringToFront();
  await host.locator("#create").tap();
  await host.locator("#waiting").waitFor();
  const id = rooms.get(host).id;
  await mate.bringToFront();
  await mate.locator(`[data-room-id="${id}"]`).click();
  await mate.locator("#waiting").waitFor();
  await host.bringToFront();
  await host.locator("#launch:enabled").tap();
  for (const p of [mate, host]) {
    await p.bringToFront();
    await p.locator("body.dive #stage canvas").waitFor();
    assert.equal(rooms.get(p).id, id);
    assert.equal(rooms.get(p).crew.length, 2);
    await p.locator("#open-map").click();
    await p.locator("#bloom-tab").click();
    await p.locator("[data-bed=ember]").click();
    await named(p, spring.name);
  }
  await swim(host, spring.at, 2.83);
  await signal(host, "Gather", true);
  await named(host, beds[0].name);
  await host.locator("#open-map").tap();
  await host.locator("#garden-sheet").waitFor();
  await shot(host, "crew-map");
  await mate.bringToFront();
  await mate.locator("#open-map").click();
  const row = mate.locator(`[data-meet="${rooms.get(host).you}"]`);
  assert.match(await row.innerText(), /air.*pollen/);
  await row.click();
  await named(mate, "Meet D1");
  await swim(mate, me(host).pos, 2.6);
  await named(mate, "Pollen");
  await signal(mate, "Take pollen");
  await named(mate, beds[0].name);
  // Leave one view on the log while the other rotates on software WebGL.
  // Both sockets keep receiving real air, position and pollen events.
  await mate.keyboard.press("j");
  await mate.locator("#logbook[open]").waitFor();
  await host.bringToFront();
  await host.setViewportSize({ width: 844, height: 390 });
  await host.locator("#chart-close").tap();
  await named(host, "Pollen");
  await checkDiveView(host, true);
  await shot(host, "relay");
  await host.locator("#log-toggle").tap();
  await mate.bringToFront();
  await mate.keyboard.press("Escape");
  await swim(mate, beds[0].at, 2.18);
  await Promise.all([planted(host, 1), planted(mate, 1)]);
  await mate.locator("#open-map").click();
  await mate.locator(`[data-meet="${rooms.get(host).you}"]`).click();
  await named(mate, "Meet D1");
  await host.close();
  await named(mate, beds[0].name);
  assert.equal(rooms.get(mate).id, id);
  assert.equal(rooms.get(mate).crew.length, 1);
  await signal(mate, "Gather");
  await named(mate, beds[1].name);
  await swim(mate, beds[1].at, 2.2);
  await planted(mate, 2);
  console.log(
    "Two real seats, rotated phone, mid-water handoff, both journals, buddy departure, survivor bloom on the original boat",
  );
}
try {
  if (process.env.BLOOM_CREW) await crew();
  else await solo();
  assert.deepEqual(errors, []);
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
