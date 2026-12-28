// Real divers and normal input only. Follow the next bearing, then solve
// from the displayed ropes rather than importing the solution or giving loot.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { district as d, dist } from "../shared/world.js";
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
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const scenes = new Map(),
  errors = [];
async function player(width, height, touch = false) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    isMobile: touch,
    hasTouch: touch,
    reducedMotion: touch ? "reduce" : "no-preference",
    deviceScaleFactor: Number(process.env.QA_DPR || 1),
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(39000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("websocket", (ws) =>
    ws.on("framereceived", ({ payload }) => {
      const s = JSON.parse(payload.toString());
      if (s.phase) scenes.set(p, s);
      else if (s.type === "motion" && scenes.has(p))
        Object.assign(scenes.get(p), {
          crew: s.crew,
          now: s.now,
          beacon: s.beacon,
        });
    }),
  );
  await p.goto(base, { waitUntil: "domcontentloaded" });
  await p.locator("#ghost-nets").waitFor();
  console.log(
    base,
    await p.locator("script[type=module][src]").getAttribute("src"),
  );
  return p;
}
const me = (p) => scenes.get(p).crew.find((m) => m.slot === scenes.get(p).you);
const desk = (p) => p.locator("#net-desk[open]");
const ends = (p) => p.locator("#net-floats button");
const order = (p) =>
  ends(p).evaluateAll((bs) => bs.map((b) => Number(b.textContent)));
async function shot(p, name) {
  if (out) {
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    await p.screenshot({ path: `${out}/${name}.png`, fullPage: false });
  }
}
async function checkBoard(p) {
  const ok = await desk(p).evaluate((d) => {
    const valid = (b) => {
      const r = b.getBoundingClientRect();
      return (
        r.width >= 44 &&
        r.height >= 44 &&
        r.x >= 0 &&
        r.right <= innerWidth + 1 &&
        r.top >= 0 &&
        r.bottom <= innerHeight + 1 &&
        b.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        )
      );
    };
    return (
      d.scrollWidth <= d.clientWidth + 1 &&
      [...d.querySelectorAll("#net-floats button,#net-exit,#net-hint")].every(
        valid,
      )
    );
  });
  assert.ok(ok, "accessible, separate, on-screen controls");
}
async function swim(p, i) {
  const site = d.pockets[i],
    bearing = p.locator("#waypoint");
  await p.locator("#mission").filter({ hasText: "RESCUE" }).waitFor();
  // Re-aim on a clear leg. Never pass through a wreck using injected positions.
  let last = "";
  const until = Date.now() + 33000;
  try {
    while (dist(me(p).pos, site.at) > site.r - 0.18) {
      const leg = await bearing.evaluate((b) => b.textContent.split(" · ")[0]);
      if (last !== leg) {
        await p.keyboard.press("r");
        last = leg;
      }
      await p.keyboard.down("w");
      const deadline = Date.now() + 380;
      while (Date.now() < deadline && dist(me(p).pos, site.at) > site.r - 0.18)
        await wait(35);
      await p.keyboard.up("w");
      if (Date.now() > until)
        throw Error(
          `${site.name} approach stopped at ${me(p).pos} toward ${last}`,
        );
    }
  } finally {
    await p.keyboard.up("w");
  }
  await p
    .locator('#interact[data-action="net"]:visible')
    .waitFor({ timeout: 6000 });
  assert.ok(dist(me(p).pos, site.at) < site.r);
  console.log(site.name, me(p).pos, me(p).air + "%");
}
async function solve(p, touch = false) {
  for (let i = 0; i < 6; i++) {
    const row = await order(p),
      a = row.findIndex((n, j) => n !== j + 1);
    if (a === -1) break;
    const b = row.indexOf(a + 1);
    if (touch) {
      await ends(p).nth(a).tap();
      await ends(p).nth(b).tap();
    } else {
      await p.keyboard.press(String(a + 1));
      await p.keyboard.press(String(b + 1));
    }
  }
  await p.locator("#free-ray").waitFor({ timeout: 5000 });
  assert.match(await p.locator("#net-counts").innerText(), /^0 crossed/);
  if (touch) await p.locator("#free-ray").tap();
  else await p.locator("#free-ray").click();
  await p.locator("#net-desk").waitFor({ state: "hidden" });
}
async function solo() {
  const p = await player(out ? 1036 : 788, out ? 720 : 565);
  await shot(p, "shore");
  await p.locator("#ghost-nets").click();
  await checkDiveView(p);
  assert.equal(scenes.get(p).quest, null);
  assert.ok(!(await p.locator("#interact").isVisible()));
  for (let i = 0; i < 3; i++) {
    await swim(p, i);
    if (i === 0) await shot(p, "saffron");
    await p.keyboard.press("e");
    await desk(p).waitFor();
    assert.equal(await ends(p).count(), 4 + i);
    await checkBoard(p);
    if (i === 1) await shot(p, "puzzle");
    if (i === 0) {
      const before = await order(p);
      await p.locator("#net-hint").click();
      assert.equal(await p.locator("#net-floats .hinted").count(), 2);
      const pos = await ends(p).evaluateAll((bs) =>
        bs.map((b) => {
          const r = b.getBoundingClientRect();
          return [r.x + r.width / 2, r.y + r.height / 2];
        }),
      );
      await p.mouse.move(...pos[0]);
      await p.mouse.down();
      await p.mouse.move(...pos[1], { steps: 4 });
      await p.mouse.up();
      const swapped = [before[1], before[0], ...before.slice(2)];
      assert.deepEqual(await order(p), swapped);
      await p.keyboard.press("Escape");
      await desk(p).waitFor({ state: "hidden" });
      await p.keyboard.press("e");
      await desk(p).waitFor();
      assert.deepEqual(await order(p), swapped);
      await p.locator("#net-undo").click();
      assert.deepEqual(await order(p), before);
      await p.waitForTimeout(180);
      assert.ok(
        await desk(p).evaluate((d) => d.contains(document.activeElement)),
        "focus after final undo must stay in the puzzle",
      );
      await p.keyboard.press("1");
      await p.keyboard.press("2");
      assert.deepEqual(await order(p), swapped);
      await p.locator("#net-reset").click();
      assert.ok(
        await desk(p).evaluate((d) => d.contains(document.activeElement)),
        "reset to keyboard control",
      );
      assert.deepEqual(await order(p), before);
    }
    await solve(p);
  }
  assert.equal(scenes.get(p).profile.pearls, 0);
  assert.equal(scenes.get(p).quest, null);
  await shot(p, "freed");
  await p.keyboard.press("m");
  await p.locator("#net-sheet").waitFor();
  await p.locator("#net-bonus").filter({ hasText: "gold wing tips" }).waitFor();
  assert.equal(await p.locator('#net-routes button:has-text("★")').count(), 3);
  await p.locator('[data-buddy="saffron"]').click();
  await shot(p, "nursery");
  await p.keyboard.press("Escape");
  await p.keyboard.press("j");
  await p.locator("#leave").click();
  await p.locator("#solo").waitFor();
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.locator("#net-tease").filter({ hasText: "3/3" }).waitFor();
  await p.locator("#solo").click();
  await p.locator("#interact:visible").waitFor();
  await p.keyboard.press("m");
  await p.locator('[data-buddy="saffron"][aria-pressed=true]').waitFor();
  await p.locator('[data-buddy="off"]').click();
  await p.locator("#song-tab").click();
  await p.locator('[data-site="organ"]').click();
  await p.locator("#waypoint").filter({ hasText: "Rose Organ" }).waitFor();
  console.log(
    "Three live nets solved at par, drag, keyboard, hint, undo, reset, re-open, gold wings, buddy reload and Whalesong handoff.",
  );
}
async function crew() {
  const p = await player(390, 844, true),
    other = await player(526, 354);
  await p.bringToFront();
  await p.locator("#create").tap();
  await p.locator("#waiting").waitFor();
  const boat = scenes.get(p).id;
  await other.bringToFront();
  await other.locator(`[data-room-id="${boat}"]`).click();
  await other.locator("#waiting").waitFor();
  await p.bringToFront();
  await p.locator("#launch:enabled").tap();
  for (const page of [p, other]) {
    await page.locator("body.dive #stage canvas").waitFor();
    assert.equal(scenes.get(page).id, boat);
    assert.equal(scenes.get(page).crew.length, 2);
  }
  async function route(page) {
    await page.bringToFront();
    await page.locator("#open-map").click();
    await page.locator("#net-tab").click();
    await page.locator('[data-net="saffron"]').click();
    await swim(page, 0);
  }
  await route(p);
  await p.locator("#interact").tap();
  await desk(p).waitFor();
  await checkBoard(p);
  await shot(p, "phone");
  const before = await order(p);
  await p.setViewportSize({ width: 844, height: 390 });
  await checkBoard(p);
  assert.deepEqual(await order(p), before);
  await shot(p, "rotated");
  await route(other);
  await other.keyboard.press("f");
  await p.bringToFront();
  await p.locator("#crew-pull").tap({ timeout: 7500 });
  assert.notDeepEqual(await order(p), before);
  assert.ok(!(await p.locator("#crew-pull").isVisible()));
  await solve(p, true);
  assert.equal(scenes.get(p).quest, null);
  assert.equal(scenes.get(p).profile.pearls, 0);
  assert.equal(
    await other.evaluate(() =>
      localStorage.getItem("lantern-divers/ghost-nets-v1"),
    ),
    null,
  );
  await other.close();
  await p.locator("#log-toggle").tap();
  await p.waitForFunction(
    () => !document.getElementById("crew-status").textContent.includes("D2"),
  );
  assert.equal(scenes.get(p).id, boat);
  assert.equal(scenes.get(p).crew.length, 1);
  console.log(
    "Touch, rotation, team pull, individual unlocks and crew departure passed.",
  );
}
try {
  if (process.env.NET_CREW) await crew();
  else await solo();
  assert.deepEqual(errors, []);
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
