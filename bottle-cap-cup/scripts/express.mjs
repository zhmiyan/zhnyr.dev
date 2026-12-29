// Use only the real controls. Without BASE, run a disposable loopback server.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { once } from "node:events";
import { chromium } from "playwright";
import { routes } from "./routes.mjs";
import { STOPS } from "../core/table.js";
const {
  BASE,
  SHELF,
  QA_OUTPUT: out,
  CHECK = "tour",
  CHROMIUM_EXECUTABLE_PATH,
} = process.env;
const entry = BASE || "http://127.0.0.1:17983/";
let server, browser;
const issues = [],
  latest = new Map();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function wait(test, what) {
  const before = Date.now();
  while (!(await test())) {
    if (issues.length) throw Error(issues.join(","));
    if (Date.now() - before > 20000) throw Error("waiting for " + what);
    await pause(50);
  }
}
async function device(width, height, touch = false) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: 1,
    acceptDownloads: true,
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(24000);
  p.setDefaultNavigationTimeout(45000);
  p.on("pageerror", (e) => issues.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text());
  });
  p.on("websocket", (w) =>
    w.on("framereceived", (f) => {
      const s = JSON.parse(f.payload);
      if (s.phase) latest.set(p, s);
      else if (s.error) issues.push(s.error);
    }),
  );
  if (SHELF) {
    await p.goto(SHELF);
    const link = p.locator('a[href="/bottle-cap-cup/"]');
    assert.equal(await link.count(), 1);
    await link.click();
    await p.waitForURL(entry);
  } else await p.goto(entry);
  assert.ok(await p.isVisible("#version"));
  assert.equal(await p.innerText("#version"), "v1.2.0");
  await p.waitForFunction(
    () =>
      document.body.classList.contains("lobby") &&
      document.querySelector("#mascots").naturalWidth > 0,
  );
  return p;
}
async function capture(p, name) {
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
    name + " width",
  );
  if (out) await p.screenshot({ path: `${out}/${name}.png` });
}
const slider = (p, key, value) =>
  p.locator("#" + key).evaluate((input, v) => {
    input.value = v;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, String(value));
async function launch(p, a, power) {
  const s = latest.get(p);
  assert.equal(s.phase, "aim");
  assert.equal(s.active, s.you);
  await slider(p, "angle", a);
  await slider(p, "power", power);
  await p.locator("#launch").click();
  await wait(() => latest.get(p)?.turn !== s.turn, "settlement");
}
async function tour() {
  const p = await device(1280, 850);
  await capture(p, "lobby");
  await p.click("#star-run");
  assert.ok(await p.isVisible("#map"), "Star Run opens the timetable");
  assert.equal(await p.locator("#stops button").count(), STOPS.length);
  await capture(p, "timetable");
  await p.click("#depart");
  await p.waitForSelector("#launch");
  if (CHECK === "metal") await p.waitForSelector("#board[data-renderer=three]");
  else assert.equal(await p.getAttribute("#board", "data-renderer"), "canvas");
  await p.locator("#guide").uncheck();
  await p.locator("#guide").check();
  await capture(p, "pier");
  for (const [i, route] of routes.entries()) {
    const s = latest.get(p);
    assert.equal(s.layout, i + 3);
    assert.equal(s.mode, "run");
    if (i === 2 || i === 3 || i === 5) {
      await p.evaluate(() => window.scrollTo(0, 0));
      await pause(240);
      await capture(p, "stop-" + i);
    }
    for (const [a, b] of route) await launch(p, a, b);
    await p.waitForSelector("#result");
    const result = latest.get(p);
    assert.deepEqual(result.winners, [0]);
    assert.equal(result.scores[0], 5);
    assert.deepEqual(result.owners, [0, 0, 0]);
    console.log(STOPS[i].name, await p.innerText("#best"));
    if (!i) {
      await p.click("#replay");
      await p.waitForFunction(() =>
        document.querySelector("#board-mode").innerText.includes("REPLAY"),
      );
      await p.waitForFunction(
        () =>
          !document.querySelector("#board-mode").innerText.includes("REPLAY"),
      );
      assert.equal(latest.get(p).turn, result.turn);
      await p.click("#retry");
      await p.waitForSelector("#launch");
      assert.equal(latest.get(p).layout, 3);
      await p.locator("#board").focus();
      await p.keyboard.press("Space");
      await p.waitForSelector("#result");
      assert.ok(latest.get(p).winners.includes(0));
      if (CHECK === "metal") break;
    }
    if (i + 1 < routes.length) {
      await p.click("#again");
      await p.waitForSelector("#launch");
    }
  }
  const dl = p.waitForEvent("download");
  await p.click("#ticket");
  const file = await dl;
  const bytes = await readFile(await file.path());
  assert.equal(bytes.subarray(1, 4).toString(), "PNG");
  assert.ok(bytes.length > 20000);
  if (out) await file.saveAs(`${out}/ticket.png`);
  await capture(p, "receipt");
  await p.click("#schedule");
  await p.waitForSelector("#map");
  await p.click("#back");
  const count = CHECK === "metal" ? 1 : 6;
  assert.match(
    await p.innerText("#stamp-count"),
    new RegExp(count + "\\s*/\\s*6"),
  );
  const foil = count === 1 ? "1" : "3";
  await p.selectOption("#foils", foil);
  await p.reload();
  await p.waitForSelector("#star-run");
  assert.equal(await p.inputValue("#foils"), foil);
  await p.click("#star-run");
  await p.waitForSelector("#map");
  await capture(p, "saved");
  await p.locator("#stops button").nth(2).click();
  await p.click("#depart");
  await p.waitForSelector("#launch");
  assert.deepEqual(latest.get(p).foils, [Number(foil)]);
  assert.equal(latest.get(p).layout, 5);
  await pause(260);
  await capture(p, "foil");
  await p.click("#leave");
  await p.waitForSelector("#lobby");
  console.log({ stamps: count, foil, download: bytes.length, main: entry });
}
async function party() {
  const host = await device(1152, 800),
    visitor = await device(390, 844, true);
  await host.click("#create");
  await host.waitForSelector("#waiting");
  const id = latest.get(host).id,
    listing = visitor.locator(`button[data-table-id="${id}"]`);
  await host.selectOption("#route", "3");
  await wait(() => latest.get(host)?.layout === 3, "host picks the pier");
  await visitor.bringToFront();
  await listing.waitFor();
  await wait(
    () =>
      listing.evaluate((b) =>
        b.parentElement.textContent.includes("Star Scramble"),
      ),
    "listed variant",
  );
  await listing.tap();
  await visitor.waitForSelector("#waiting");
  assert.equal(latest.get(visitor).id, id);
  assert.equal(latest.get(visitor).players, 2);
  assert.ok(!(await visitor.isVisible("#choose")));
  await host.bringToFront();
  await host.click("#start");
  await host.waitForSelector("#launch");
  await capture(host, "party");
  for (let n = 0; n < 6; n++) {
    const p = n % 2 ? visitor : host;
    await p.bringToFront();
    await p.waitForSelector("#hold");
    const s = latest.get(p);
    assert.equal(s.used[0] + s.used[1], n);
    assert.equal(s.owners.length, 5);
    if (n === 0) await launch(p, 10, 70);
    else if (n === 1) {
      assert.equal(s.owners.filter((x) => x === 0).length, 1);
      assert.equal(s.scores[0], 5);
      await capture(p, "party-phone");
      await p.setViewportSize({ width: 844, height: 390 });
      await pause(300);
      await capture(p, "party-wide");
      await launch(p, -10, 68);
    } else await p.locator("#hold").click();
  }
  for (const p of [visitor, host]) await p.waitForSelector("#result");
  const a = latest.get(host),
    b = latest.get(visitor);
  assert.deepEqual(a.owners, b.owners);
  assert.deepEqual(a.scores, b.scores);
  assert.deepEqual(a.winners, b.winners);
  assert.deepEqual(a.used, [3, 3]);
  assert.deepEqual(a.scores, [5, 3]);
  assert.deepEqual(b.winners, [0]);
  await capture(host, "final-party");
  await host.click("#again");
  await visitor.tap("#again");
  await visitor.waitForSelector("#launch");
  assert.equal(latest.get(visitor).layout, 4);
  assert.equal(latest.get(visitor).active, 1);
  assert.deepEqual(latest.get(visitor).owners, [-1, -1, -1, -1, -1]);
  await host.click("#leave");
  await visitor.waitForSelector("#waiting");
  await visitor.waitForSelector("#choose");
  await host.bringToFront();
  const newRow = host.locator(`button[data-table-id="${id}"]`);
  await newRow.waitFor();
  await visitor.tap("#leave");
  await newRow.waitFor({ state: "detached" });
  console.log({
    matched: id,
    players: a.players,
    scores: a.scores,
    winners: a.winners,
    rotated: true,
    rematch: true,
    reopened: true,
    cleaned: true,
  });
}
async function touch() {
  const p = await device(390, 844, true),
    cdp = await p.context().newCDPSession(p);
  await capture(p, "mobile-menu");
  await p.tap("#star-run");
  await p.waitForSelector("#map");
  await capture(p, "mobile-map");
  await p.tap("#depart");
  await p.waitForSelector("#launch");
  await pause(250);
  await capture(p, "mobile-run");
  for (const [width, height] of [
    [320, 568],
    [667, 375],
    [844, 390],
    [820, 1180],
    [1024, 768],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await pause(230);
    await capture(p, "size-" + width);
    const r = await p.locator("#board").boundingBox();
    assert.ok(
      r.x >= 0 && r.y >= 0 && r.y + r.height <= height + 0.5,
      JSON.stringify({ width, r }),
    );
    assert.ok(Math.abs(r.height / r.width - 1.25) < 0.01);
    const box = await p.locator("#launch").boundingBox();
    console.log(
      width,
      height,
      "board",
      Math.round(r.width),
      "flick bottom",
      Math.round(box.y + box.height),
    );
    assert.ok(box.y + box.height <= height, "entire flick button visible");
  }
  const gesture = async (cancel) => {
    const r = await p.locator("#board").boundingBox(),
      x = r.x + r.width * 0.43,
      y = r.y + r.height * 0.5;
    const send = (type, power) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          power === null
            ? []
            : [{ x, y: y + (power * 1.75 * r.height) / 9, id: 3 }],
      });
    await send("touchStart", 0);
    await send("touchMove", 0.37);
    if (!cancel) await send("touchMove", 0.72);
    await send(cancel ? "touchCancel" : "touchEnd", null);
  };
  await gesture(true);
  await pause(180);
  assert.equal(await p.inputValue("#power"), "65");
  assert.equal(latest.get(p).used[0], 0);
  await gesture(false);
  await p.waitForSelector("#result");
  assert.equal(latest.get(p).scores[0], 5);
  await capture(p, "won");
  await p.tap("#again");
  await p.waitForSelector("#launch");
  assert.equal(latest.get(p).layout, 4);
  const r = await p.locator("#board").boundingBox();
  await p.touchscreen.tap(r.x + r.width * 0.2, r.y + r.height * 0.55);
  assert.ok(Number(await p.inputValue("#angle")) < 0);
  assert.equal(latest.get(p).used[0], 0);
  for (let i = 0; i < 4; i++) await launch(p, 0, 5);
  await p.waitForSelector("#result");
  assert.deepEqual(latest.get(p).winners, []);
  assert.ok(!(await p.isVisible("#ticket")));
  await p.tap("#retry");
  await p.waitForSelector("#launch");
  assert.equal(latest.get(p).layout, 4);
  assert.deepEqual(latest.get(p).owners, [-1, -1, -1]);
  await p.tap("#leave");
  await p.reload();
  await p.waitForSelector("#lobby");
  assert.equal(await p.innerText("#stamp-count"), "1 / 6");
  console.log("touch cancel, pull, tap, loss, retry, reload ok");
}
try {
  if (!BASE) {
    const { makeServer } = await import("../server/app.js");
    server = await makeServer({ origin: new URL(entry).origin });
    server.http.listen(17983, "127.0.0.1");
    await once(server.http, "listening");
  }
  if (out) await mkdir(out, { recursive: true });
  browser = await chromium.launch({
    executablePath: CHROMIUM_EXECUTABLE_PATH,
    args: [
      "--disable-dev-shm-usage",
      ...(["metal", "hunt-metal"].includes(CHECK)
        ? ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"]
        : ["--disable-gpu", "--disable-webgl"]),
    ],
  });
  if (CHECK === "tour" || CHECK === "metal") await tour();
  else if (CHECK === "party") await party();
  else if (CHECK === "touch") await touch();
  else if (CHECK.startsWith("hunt")) {
    const { hunt } = await import("./hunt.mjs");
    await hunt({
      CHECK,
      device,
      latest,
      wait,
      launch,
      slider,
      out,
      pause,
      capture,
    });
  } else throw Error("unknown check");
  assert.deepEqual(issues, []);
  console.log(CHECK, "PASS", issues);
} finally {
  if (issues.length) console.error(issues);
  await browser?.close();
  await server?.stop();
}
