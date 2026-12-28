// UI-only playthrough. Incoming snapshots are observed to check outcomes; all movement uses actual controls.
import { chromium } from "playwright";
import {
  checkDiveView,
  leaveWithFullscreen,
  openLog,
  closeLog,
  inLog,
} from "./viewport-check.mjs";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { lamps } from "../shared/crossing.js";
import { district as d, dist, airSource, atDock } from "../shared/world.js";
const base = new URL(process.env.BASE || "http://127.0.0.1:17951/").href,
  out = process.env.QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
const delay = (ms) => new Promise((ok) => setTimeout(ok, ms)),
  latest = new Map(),
  errors = [];
async function device(width, height, touch) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    // Optional software WebGL budget. CSS viewports and all hit checks stay intact.
    deviceScaleFactor: Number(process.env.QA_DPR || 1),
    isMobile: touch,
    hasTouch: touch,
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(30000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("websocket", (w) =>
    w.on("framereceived", (f) => {
      const v = JSON.parse(f.payload.toString());
      if (v.phase) latest.set(p, v);
      else if (v.type === "motion" && latest.has(p))
        latest.set(p, {
          ...latest.get(p),
          crew: v.crew,
          beacon: v.beacon,
          now: v.now,
        });
    }),
  );
  await p.goto(base);
  await p.locator("#solo").waitFor();
  assert.equal(
    await p.locator("#stage canvas").count(),
    0,
    "browsing the lobby allocates no WebGL context",
  );
  return p;
}
const shot = async (p, name) => {
  if (out) {
    await p.bringToFront();
    await p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    await p.screenshot({
      path: `${out}/${name}.png`,
      fullPage: false,
      timeout: 45000,
    });
  }
};
async function until(p, pred, why, ms = 8000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    const s = latest.get(p);
    if (s && pred(s)) return s;
    await delay(55);
  }
  throw Error("Did not reach " + why);
}
const me = (p) => {
  const s = latest.get(p);
  return s.crew.find((x) => x.slot === s.you);
};
async function swimTo(p, target, tol = 0.68) {
  await p.locator("#stage").focus();
  const keys = new Set();
  async function set(needed) {
    for (const key of [...keys])
      if (!needed.includes(key)) {
        await p.keyboard.up(key);
        keys.delete(key);
      }
    for (const key of needed)
      if (!keys.has(key)) {
        await p.keyboard.down(key);
        keys.add(key);
      }
  }
  let settled = 0;
  const start = Date.now();
  try {
    while (Date.now() - start < 17500) {
      const { pos, yaw } = me(p);
      const [dx, dy, dz] = target.map((x, i) => x - pos[i]);
      if (dist(pos, target) < tol) {
        await set([]);
        if (++settled >= 3) return;
        await delay(90);
        continue;
      }
      settled = 0;
      const c = Math.cos(yaw),
        s = Math.sin(yaw),
        right = dx * c - dz * s,
        front = -dx * s - dz * c;
      const needed = [];
      if (Math.abs(right) > 0.32) needed.push(right > 0 ? "d" : "a");
      if (Math.abs(front) > 0.32) needed.push(front > 0 ? "w" : "s");
      if (Math.abs(dy) > 0.32) needed.push(dy > 0 ? "Space" : "q");
      await set(needed);
      await delay(70);
    }
    throw Error(`Swim did not reach ${target}; actual ${me(p).pos}`);
  } finally {
    await set([]);
  }
}
async function click(p, id) {
  await p.locator("#" + id).click();
  await delay(190);
}
// This uses the banked campaign, the native compass, normal strokes and real
// echo frames. No fabricated late-game save and no calls to the room API.
async function nightFerry(p) {
  const action = p.locator("#interact");
  await action.filter({ hasText: "Night Ferry" }).waitFor();
  await p.keyboard.press("e");
  await p.locator("#waypoint").filter({ hasText: lamps[0].name }).waitFor();
  for (const [i, l] of lamps.entries()) {
    const approach = async (goal) => {
      await p.keyboard.press("r");
      await p.keyboard.down("w");
      try {
        await until(p, () => dist(me(p).pos, l.at) <= goal, l.name, 18000);
      } finally {
        await p.keyboard.up("w");
      }
    };
    await approach(4.75);
    await p.locator('#pulse:enabled[data-near="true"]').waitFor();
    if (!i) {
      await p
        .locator("#relic-tag")
        .filter({ hasText: "Light the halo" })
        .waitFor();
      await shot(p, "first-lamp");
    }
    await p.keyboard.press("f");
    await until(
      p,
      (s) => s.beacon && dist(s.beacon.at, l.at) <= 6,
      l.name + " echo",
    );
    if (dist(me(p).pos, l.at) > 1.65) await approach(1.4);
    await p
      .locator("#waypoint")
      .filter({ hasText: lamps[i + 1]?.name || "Ferry bell" })
      .waitFor();
    console.log("Ferry lit", l.name);
  }
  await p.keyboard.press("r");
  await p.keyboard.down("w");
  try {
    await until(p, () => dist(me(p).pos, d.dock) < 1.85, "mooring");
  } finally {
    await p.keyboard.up("w");
  }
  await action.filter({ hasText: "Ring" }).waitFor();
  await p.keyboard.press("e");
  await p.locator("#arrival[open]").waitFor();
  await shot(p, "homecoming");
  await p.keyboard.press("Escape");
  await p.locator("#arrival").waitFor({ state: "hidden" });
  assert.equal(latest.get(p).profile.pearls, 8);
  await p.locator("#interact").filter({ hasText: "Starwake" }).waitFor();
  console.log("Ferry home, Starwake restored, eight pearls intact");
}
async function touchDive(p) {
  await p.locator("#stick").scrollIntoViewIfNeeded();
  const pad = await p.locator("#stick").boundingBox(),
    down = await p.locator("#sink").boundingBox();
  const c = await p.context().newCDPSession(p),
    at = (id, x, y) => ({ id, x, y, radiusX: 4, radiusY: 4 });
  const left = at(1, pad.x + pad.width * 0.5, pad.y + pad.height * 0.5),
    right = at(2, down.x + down.width * 0.5, down.y + down.height * 0.5);
  await c.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [left],
  });
  await c.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [left, right],
  });
  left.y -= 22;
  await c.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [left, right],
  });
  await until(
    p,
    (s) => {
      const a = s.crew.find((x) => x.slot === s.you);
      return a.pos[1] < -2.2 && a.pos[2] < 5.25;
    },
    "simultaneous touch swim + dive",
  );
  await c.send("Input.dispatchTouchEvent", {
    type: "touchCancel",
    touchPoints: [],
  });
  await c.detach();
  await delay(550);
  const a = me(p).pos;
  await delay(350);
  assert.ok(dist(a, me(p).pos) < 0.12, "cancelled touch stops movement");
}
try {
  const desk = await device(1160, 820, false);
  await shot(desk, "harbor");
  await click(desk, "solo");
  // The first click loads WebGL before connecting. Wait for a mounted dive
  // before applying the much shorter in-room action deadline.
  await desk.locator("body.dive #stage canvas").waitFor({ state: "visible" });
  await until(desk, (s) => s.phase === "dive", "solo dive");
  await checkDiveView(desk);
  assert.ok(await desk.locator("#revision").count());
  assert.doesNotMatch(await desk.locator("#waypoint").innerText(), / · 0 m/);
  await shot(desk, "dock");
  await click(desk, "pulse");
  await until(desk, (s) => s.beacon?.by === s.you, "lantern echo");
  await desk.locator("#waypoint").filter({ hasText: "Starlace" }).waitFor();
  // The keyboard driver presses full axes, not the compass's exact diagonal.
  // Clear the two pier pilings before strafing west to the ray.
  await swimTo(desk, [0, -4, 0]);
  await swimTo(desk, [-3, -4, -0.35], 0.98);
  await desk.locator("#pulse:enabled").waitFor();
  await click(desk, "pulse");
  await desk.waitForFunction(() =>
    document.querySelector("#atlas-count").textContent.includes("1/3"),
  );
  await swimTo(desk, d.dock, 1.1);
  await openLog(desk);
  const dockBefore = [...me(desk).pos];
  await desk.keyboard.down("w");
  await delay(440);
  await desk.keyboard.up("w");
  assert.ok(
    dist(dockBefore, me(desk).pos) < 0.05,
    "keyboard movement is suspended in the logbook",
  );
  await desk.keyboard.press("Escape");
  await desk.locator("#logbook").waitFor({ state: "hidden" });
  assert.equal(latest.get(desk).profile.completed.length, 0);
  for (const [i, q] of d.requests.entries()) {
    console.log("Request:", q.item);
    if (i) {
      assert.equal(
        await desk.locator("#interact").innerText(),
        "Open workshop",
      );
      await click(desk, "interact");
      await desk.locator("#logbook[open]").waitFor();
      await click(desk, "upgrade");
      await closeLog(desk);
      await until(desk, (s) => s.profile.lens === q.lens, "lantern upgrade");
    }
    await click(desk, "interact");
    await until(desk, (s) => s.quest === q.id, "accept request");
    if (!i)
      await desk
        .locator("#steer-tip")
        .filter({ hasText: "aim" })
        .waitFor({ state: "attached" });
    if (q.entry) await swimTo(desk, q.entry);
    await swimTo(desk, q.at);
    if (!i) {
      await desk.keyboard.press("h");
      await desk.locator('#air-route[aria-pressed="true"]').waitFor();
      assert.match(await desk.locator("#mission").textContent(), /AIR DETOUR/);
      await desk.locator("#air-route").click();
      await desk.locator('#air-route[aria-pressed="false"]').waitFor();
      assert.equal(latest.get(desk).quest, q.id);
    }
    if (i === 1) {
      await desk.locator("#relic-tag").waitFor({ state: "visible" });
      assert.match(await desk.locator("#relic-tag").innerText(), /compass/i);
      await shot(desk, "under-the-wreck");
    }
    if (i === 2) await shot(desk, "grotto");
    await click(desk, "interact");
    await until(desk, (s) => s.carrier === s.you, "recover relic");
    if (!i)
      await desk
        .locator("#steer-tip")
        .filter({ hasText: /R to face home.*hold W/i })
        .waitFor();
    if (q.entry) await swimTo(desk, q.entry);
    await swimTo(desk, d.dock, 1.1);
    await click(desk, "interact");
    await until(
      desk,
      (s) => s.profile.completed.includes(q.id),
      "return and bank",
    );
  }
  assert.equal(latest.get(desk).chapterDone, true);
  assert.equal(latest.get(desk).profile.pearls, 8);
  await shot(desk, "journal-complete");
  await nightFerry(desk);
  await desk.reload({ waitUntil: "domcontentloaded" });
  await desk.locator("#loading").waitFor({ state: "hidden" });
  latest.delete(desk);
  await click(desk, "solo");
  await desk.locator("body.dive #stage canvas").waitFor({ state: "visible" });
  await until(
    desk,
    (s) => s.chapterDone && s.profile.lens === 3,
    "reload restores banked journal",
  );
  await openLog(desk);
  await desk.locator("#replay-arrival:visible").waitFor();
  await desk.locator("#replay-arrival").click();
  await desk.locator("#arrival[open]").waitFor();
  await desk.locator("#end-arrival").click();
  await desk.locator("#arrival").waitFor({ state: "hidden" });
  assert.match(await desk.locator("#atlas-count").innerText(), /1\/3/);
  await leaveWithFullscreen(desk);
  // The phone still rotates at full size. Bound the other software GL buffer
  // while both browsers are drawing the same expedition on a CPU-only host.
  await desk.setViewportSize({ width: 640, height: 400 });
  const phone = await device(390, 844, true);
  await phone.locator("#create").tap();
  await phone.locator("#waiting").waitFor();
  const host = latest.get(phone),
    join = desk.getByRole("button", { name: "Join " + host.name, exact: true });
  await join.waitFor();
  assert.equal(await join.getAttribute("data-room-id"), host.id);
  await join.click();
  await until(
    desk,
    (s) => s.id === host.id && s.crew.length === 2,
    "guest seated",
  );
  await phone.bringToFront();
  console.log("Boarded, launching crew");
  await phone.locator("#launch:enabled").tap({ timeout: 60000 });
  const underway = (s) =>
    s.id === host.id && s.phase === "dive" && s.crew.length === 2;
  await Promise.all([
    until(phone, underway, "host launch"),
    until(desk, underway, "guest launch"),
  ]);
  await checkDiveView(phone, true);
  // A personal skiff round must yield immediately when a crewmate accepts
  // the next request. Do this from the same veteran profile, not a seeded room.
  await desk.bringToFront();
  await openLog(desk);
  await desk.locator("#skiff-launch").click();
  await desk.locator("#star-launch").click();
  await desk.locator('#skiff[data-phase="sailing"]').waitFor();
  await desk.keyboard.press("p");
  await desk.locator('#skiff[data-phase="paused"]').waitFor();
  const pausedScore = await desk.locator("#sky-note").textContent();
  await phone.bringToFront();
  await phone.locator("#interact").tap();
  await until(desk, (s) => s.quest === d.requests[0].id, "shared request");
  await desk.locator("#skiff").waitFor({ state: "hidden" });
  await desk
    .locator("#skiff-launch:disabled")
    .filter({ hasText: "Resume Starfall" })
    .waitFor({ state: "attached" });
  assert.equal(latest.get(desk).id, host.id);
  assert.equal(latest.get(desk).profile.pearls, 8);
  await touchDive(phone);
  await phone.locator("#air-route").tap();
  await phone.locator('#air-route[aria-pressed="true"]').waitFor();
  await phone.locator("#air-route").tap();
  await phone.locator('#air-route[aria-pressed="false"]').waitFor();
  await inLog(phone, "ping");
  await until(desk, (s) => s.beacon?.by === 0, "visible buddy beacon");
  await checkDiveView(phone, true);
  await shot(phone, "phone-dive");
  const boatId = latest.get(phone).id;
  await phone.setViewportSize({ width: 844, height: 390 });
  await checkDiveView(phone, true);
  await inLog(phone, "recall");
  await until(
    phone,
    (s) => dist(s.crew.find((x) => x.slot === s.you).pos, d.dock) < 0.1,
    "same boat, recalled",
  );
  await touchDive(phone);
  assert.equal(latest.get(phone).id, boatId);
  await shot(phone, "phone-landscape");
  assert.ok(
    await phone.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await swimTo(desk, d.requests[0].at);
  await click(desk, "interact");
  // A hand-in can succeed even below the surface. Exercise that boundary
  // directly; being inside the dock radius is not the skiff's air check.
  await swimTo(desk, [d.dock[0], -2.1, d.dock[2]], 0.54);
  assert.ok(atDock(d, me(desk).pos) && !airSource(d, me(desk).pos));
  await click(desk, "interact");
  await until(phone, (s) => s.profile.pearls === 3, "shared newcomer reward");
  assert.equal(
    latest.get(desk).profile.pearls,
    8,
    "veteran not rewarded twice",
  );
  await desk.bringToFront();
  await until(desk, (s) => s.quest === null, "crew hand-in");
  await openLog(desk);
  assert.ok(await desk.locator("#skiff-launch").isDisabled());
  assert.match(
    await desk.locator("#star-access").textContent(),
    /Up or Space to surface/i,
  );
  // No waiting a frame to return keyboard focus: Space must be a stroke,
  // not a second activation of the button that opened the log.
  const focused = await desk.locator("#close-log").evaluate((button) => {
    button.click();
    return document.activeElement.id;
  });
  assert.equal(focused, "stage");
  await desk.keyboard.down("Space");
  try {
    await until(
      desk,
      () => !!airSource(d, me(desk).pos),
      "surface to resume skiff",
    );
  } finally {
    await desk.keyboard.up("Space");
  }
  await openLog(desk);
  await desk
    .locator("#skiff-launch:enabled")
    .filter({ hasText: "Resume Starfall" })
    .click();
  await desk.locator('#skiff[data-phase="paused"]').waitFor();
  assert.equal(await desk.locator("#sky-note").textContent(), pausedScore);
  await desk.locator("#star-launch").click();
  await desk.locator('#skiff[data-phase="sailing"]').waitFor();
  await desk.locator("#sky-back").click();
  // A first-time bellkeeper can light a veteran's crossing without inheriting
  // the chapter or its reward. Two distinct browser profiles, same boat.
  await openLog(desk);
  await desk.locator("#crossing").click();
  await desk.locator("#waypoint").filter({ hasText: lamps[0].name }).waitFor();
  await openLog(desk);
  await phone.bringToFront();
  await inLog(phone, "recall");
  await until(phone, () => dist(me(phone).pos, d.dock) < 0.1, "start at pier");
  await swimTo(phone, [0, -5, 0], 1.05);
  await swimTo(phone, lamps[0].at, 1.15);
  await phone.locator("#pulse:enabled").tap();
  await until(
    desk,
    (s) => s.beacon?.by === host.you && dist(s.beacon.at, lamps[0].at) < 1.65,
    "crew-lit star",
  );
  await desk
    .locator("#pilot-note")
    .filter({ hasText: lamps[1].name })
    .waitFor();
  assert.equal(latest.get(phone).chapterDone, false);
  assert.equal(latest.get(phone).profile.pearls, 3);
  assert.equal(latest.get(desk).profile.pearls, 8);
  await desk.bringToFront();
  await desk.locator("#leave").click();
  await phone.bringToFront();
  await until(
    phone,
    (s) => s.crew.length === 1 && s.phase === "dive",
    "remaining diver can continue",
  );
  await phone.setViewportSize({ width: 1024, height: 768 });
  await checkDiveView(phone, true);
  await shot(phone, "tablet-landscape");
  assert.ok(
    await phone.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await inLog(phone, "recall");
  await until(
    phone,
    (s) => dist(s.crew[0].pos, d.dock) < 0.1,
    "tablet at surface",
  );
  await touchDive(phone);
  await inLog(phone, "recall");
  await until(phone, (s) => dist(s.crew[0].pos, d.dock) < 0.1, "safe recall");
  await inLog(phone, "leave");
  await phone.locator("#solo").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      base,
      soloRequests: 3,
      crewQuestSuspendedAndResumedSkiff: true,
      surfacedAfterSubmergedHandIn: true,
      nightFerry: true,
      crewLitFirstLamp: true,
      lens: 3,
      savedAcrossReload: true,
      pulseAndFieldGuideRestored: true,
      swamUnderWreck: true,
      crewSharedRecovery: true,
      noDuplicateReward: true,
      touchSwimAndDepth: true,
      fullscreenDiveViewport: true,
      phonePortrait: true,
      phoneLandscape: true,
      tabletLandscape: true,
      consoleErrors: errors,
    }),
  );
} finally {
  await browser.close();
}
