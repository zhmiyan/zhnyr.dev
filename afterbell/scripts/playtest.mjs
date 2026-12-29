// Browser checks only: screen cues, real controls, public page. No game-state injection or debug switches.
import { checkNight } from "./night-check.mjs";
import { tours } from "../game/express.js";
import { lines } from "../game/station.js";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../dist/", import.meta.url)),
  shots = process.env.SHOTS,
  live = process.env.BASE;
let server = null,
  base = live;
const errors = [];
if (shots) await mkdir(shots, { recursive: true });
if (!base) {
  const types = {
    ".js": "text/javascript",
    ".html": "text/html",
    ".css": "text/css",
    ".webp": "image/webp",
  };
  server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    let n = url.pathname;
    if (n === "/") n = "/index.html";
    if (!/^\/[a-zA-Z0-9_./-]+$/.test(n) || n.includes(".."))
      return res.writeHead(404).end();
    try {
      const data = await readFile(path.join(root, n));
      res.setHeader("Content-Type", types[path.extname(n)] || "text/plain");
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  base = "http://127.0.0.1:" + server.address().port + "/";
}
const paper = process.env.PAPER === "1";
const browser = await chromium.launch({
  args: paper
    ? ["--disable-gpu", "--disable-webgl", "--disable-dev-shm-usage"]
    : [
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--disable-dev-shm-usage",
      ],
});
const delay = (v) => new Promise((ok) => setTimeout(ok, v));
async function newPage(w, h, touch = false, flat = false) {
  const c = await browser.newContext({
    viewport: { width: w, height: h },
    isMobile: touch,
    hasTouch: touch,
  });
  if (flat)
    await c.addInitScript(() => {
      const old = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (n, ...rest) {
        if (n === "webgl2" || n === "webgl") return null;
        return old.call(this, n, ...rest);
      };
    });
  const p = await c.newPage();
  p.setDefaultTimeout(12000);
  p.setDefaultNavigationTimeout(32000);
  p.on("websocket", () => errors.push("Unexpected solo socket"));
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith(base))
      errors.push("HTTP " + r.status() + " " + r.url());
  });
  await p.goto(base, { waitUntil: "domcontentloaded" });
  await p.waitForFunction(
    () =>
      document.querySelector("#role-hint")?.textContent &&
      document.querySelector("#role")?.options.length,
  );
  assert.equal(await p.locator("#release").innerText(), "v1.6.0");
  return [p, c];
}
const vis = (p, id) => p.locator("#" + id).isVisible(),
  snap = async (p, n) => {
    if (shots)
      await p.screenshot({
        timeout: 30000,
        path: path.join(shots, n + ".png"),
      });
  };
async function launch(p, touch = false, flat = paper) {
  await p.locator("#start")[touch ? "tap" : "click"]();
  await p
    .locator(
      `#world canvas[aria-label="${flat ? "Illustrated" : "3D"} tram platform"]`,
    )
    .waitFor();
  await p.locator("#hud").waitFor();
  assert.equal(
    await p.evaluate(() => {
      const c = document.querySelector("canvas").getBoundingClientRect();
      return (
        Math.abs(c.width - innerWidth) + Math.abs(c.height - innerHeight) < 3 &&
        document.documentElement.scrollHeight <= innerHeight + 1
      );
    }),
    true,
  );
}
const position = (p) =>
  p.evaluate(() => {
    function v(id) {
      let r = document.getElementById(id).getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height];
    }
    return {
      me: v("keeper"),
      cat: document.getElementById("cat-marker").hidden
        ? null
        : v("cat-marker"),
      go: v("beacon"),
      task: document.getElementById("goal").textContent,
      mode: document.getElementById("sheet").hidden
        ? "play"
        : document.getElementById("title").textContent,
      lit: document.getElementById("count").textContent,
    };
  });
// Drag from the instructions across the real Choir fork card without clicking it.
async function checkKitSelection(p) {
  const textPoint = (selector) =>
    p.locator(selector).evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const box = range.getClientRects()[0];
      return { x: box.left + 3, y: box.top + box.height / 2 };
    });
  assert.equal(await p.locator("#shelves button:visible").count(), 5);
  await p.locator("#shelf-masks").click();
  assert.ok(await p.locator("#fox").isVisible());
  assert.ok(await p.locator("#tiger").isVisible());
  await p.locator("#shelf-relics").click();
  assert.ok(await p.locator("#pennant").isVisible());
  assert.ok(await p.locator("#brake").isVisible());
  await p.locator("#shelf-charms").click();
  assert.equal(await p.locator("#tools .option:visible").count(), 4);
  assert.ok(await p.locator("#comet").isVisible());
  await p.locator("#shelf-kit").click();
  assert.ok(await p.locator("#clockwork").isVisible());
  await p.locator("#shelf-tools").click();
  const from = await textPoint("#guide-copy"),
    to = await textPoint("#sweep small");
  await p.mouse.move(from.x, from.y);
  await p.mouse.down();
  await p.mouse.move(to.x, to.y, { steps: 12 });
  await p.mouse.up();
  assert.equal(
    await p.evaluate(() => getSelection().toString()),
    "",
    "dragging across Choir fork must not select game text",
  );
  assert.ok(
    await p.locator("#sweep").isVisible(),
    "dragging across an upgrade does not pick it",
  );
  await p.locator("#stride").focus();
  await p.keyboard.press("Tab");
  assert.ok(
    await p.locator("#sweep").evaluate((el) => el.matches(":focus-visible")),
    "keyboard players can still see which upgrade has focus",
  );
}
async function win(p, rescue = false, stop = -1, duel = false, luggage = 0) {
  const buttons = new Set();
  const key = async (k, on) => {
    if (on && !buttons.has(k)) {
      await p.keyboard.down(k);
      buttons.add(k);
    } else if (!on && buttons.has(k)) {
      await p.keyboard.up(k);
      buttons.delete(k);
    }
  };
  const release = async () => {
    for (const k of [...buttons]) await key(k, false);
  };
  let chose = false,
    paid = false;
  const until = Date.now() + 120000;
  try {
    while (Date.now() < until) {
      const v = await position(p);
      if (v.mode === "All aboard!") return;
      if (v.mode === "Fare shop") {
        await release();
        const balance = Number.parseInt(
          await p.locator("#guide-copy").innerText(),
          10,
        );
        if (duel) {
          assert.ok(balance >= 4);
          await p.locator("#leave-shop").click();
          paid = true;
          continue;
        }
        if (stop > 0) {
          assert.ok(
            balance >= 4 + luggage,
            "two bells plus the fares packed at the previous stop",
          );
          await p.locator("#leave-shop").click();
          paid = true;
          continue;
        }
        if (rescue) assert.equal(balance, 6);
        else assert.ok([4, 6].includes(balance));
        const size = p.viewportSize();
        await p.setViewportSize({ width: 844, height: 390 });
        await p.waitForFunction(() => innerHeight === 390);
        const reachable = await p.locator("#leave-shop").evaluate((button) => {
          const b = button.getBoundingClientRect();
          return (
            b.top >= 0 &&
            b.bottom <= innerHeight &&
            button.contains(
              document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2),
            )
          );
        });
        assert.ok(
          reachable,
          "Continue shift is on screen without scrolling the catalogue",
        );
        if (balance === 6) {
          await p.locator("#milk").click();
          assert.ok(await p.locator("#milk").isDisabled());
          assert.match(
            await p.locator("#shop-status").innerText(),
            /3 fares left/,
          );
          await p.locator("#encore").click();
        } else {
          await p.locator("#shelf-tools").click();
          await p.locator("#tempo").click();
        }
        // A locator can silently scroll to a hidden exit. Check what a player actually sees before any further click.
        const probe = await p.evaluate(() => {
          const el = document.querySelector("#leave-shop"),
            box = el.getBoundingClientRect();
          return {
            inShop: !document.querySelector("#sheet").hidden,
            available: document.querySelectorAll("#tools button:enabled")
              .length,
            leaveBottom: Math.round(box.bottom),
            viewport: innerHeight,
          };
        });
        assert.ok(
          !probe.inShop,
          "confirmed last affordable purchase must resume without another click: " +
            JSON.stringify(probe),
        );
        await p.locator("#hud").waitFor();
        assert.equal(
          Number.parseInt(await p.locator("#fares").innerText(), 10),
          balance === 6 ? 0 : 1,
        );
        paid = true;
        await p.setViewportSize(size);
        continue;
      }
      if (v.mode === "Keeper’s kit") {
        await release();
        if (duel) {
          await p.locator(stop === 2 ? "#shelf-kit" : "#shelf-tools").click();
          if (stop === 1) assert.ok(await p.locator("#sweep").isDisabled());
          await p.locator(["#sweep", "#tempo", "#lining"][stop]).click();
          chose = true;
          continue;
        }
        if (stop > 0) {
          await p.locator("#shelf-tools").click();
          assert.ok(await p.locator("#stride").isDisabled());
          await p.locator(stop === 1 ? "#shelf-kit" : "#shelf-charms").click();
          await p.locator(stop === 1 ? "#lining" : "#nine").click();
          chose = true;
          continue;
        }
        if (rescue)
          assert.match(
            await p.locator("#pet-ticket").innerText(),
            /Biscuit is safe/,
          );
        if (!chose) {
          await checkKitSelection(p);
          await snap(p, "kit");
        }
        chose = true;
        await p.locator("#stride").click();
        continue;
      }
      assert.equal(v.mode, "play", "unexpected " + JSON.stringify(v));
      const dest =
        rescue && !chose && v.cat && /Carry/.test(v.task) ? v.cat : v.go;
      const dx = dest[0] - v.me[0],
        dz = dest[1] - v.me[1],
        carry = /Carry|Board|Swing/.test(v.task),
        timing = /Dash now/.test(v.task);
      await key("j", duel || paid);
      for (const [k, val] of [
        ["a", dx < -8],
        ["d", dx > 8],
        ["w", dz < -7],
        ["s", dz > 7],
      ])
        await key(k, (carry || timing) && val);
      if (timing) await p.keyboard.press("Space");
      await delay(55);
    }
    throw Error(
      `No boarding at ${await p.locator("#line").inputValue()}: ` +
        JSON.stringify(await position(p)),
    );
  } finally {
    await release();
  }
}
async function rideExpress(id) {
  const [p, c] = await newPage(940, 620),
    tour = tours[id];
  if (tour.duel) {
    assert.ok(await vis(p, "rush"), "the boss rush must be discoverable");
    await p.locator("#rush").click();
    assert.equal(await p.locator("#tour").inputValue(), id);
    assert.match(await p.locator("#story").innerText(), /mask/i);
  } else {
    await p.locator("#service").click();
    await p.locator("#tour").selectOption(id);
  }
  await p.locator("#role").selectOption(process.env.ROLE ?? "keeper");
  await launch(p);
  const summary = [];
  let luggage = 0;
  for (const [i, stop] of tour.stops.entries()) {
    if (i) {
      await p.locator("#next").click();
      await p.locator("#hud").waitFor();
    }
    const label = await p.locator("#line-label").innerText();
    assert.ok(label.includes(lines[stop].name.toUpperCase()));
    assert.ok(label.includes(`${i + 1}/3`));
    if (tour.duel) {
      assert.ok(await vis(p, "boss-bar"));
      assert.match(await p.locator("#guardian").innerText(), /Masked/i);
    }
    assert.equal(
      parseInt(await p.locator("#fares").textContent(), 10),
      luggage,
    );
    await win(
      p,
      (id === "milk" || id === "post") && i === 0,
      i,
      !!tour.duel,
      luggage,
    );
    if (i < 2) {
      const pack = await p.locator("#stub-bonus").textContent();
      luggage = Number(pack.match(/\+ (\d+) fare/)[1]);
      assert.ok(luggage >= 0 && luggage <= 4);
    }
    if (tour.duel)
      assert.match(await p.locator("#guide-copy").textContent(), /2 masks/);
    const stub = await p.locator("#stub").innerText();
    assert.ok(stub.includes(tour.name));
    assert.equal(await p.locator("#splits li").count(), i + 1);
    assert.match(await p.locator("#stub-total").textContent(), /Trip total/);
    assert.match(await p.locator("#results").textContent(), /This stop/);
    assert.equal(await vis(p, "apply-paint"), i === 2);
    summary.push([label, stub]);
    assert.equal(
      await p.evaluate(
        (key) => localStorage.getItem(key),
        "afterbell:score:" + stop,
      ),
      null,
    );
  }
  assert.equal(await p.locator("#next").isVisible(), false);
  assert.ok(summary.at(-1)[1].includes(tour.paint));
  await snap(p, "final-ticket");
  const initial = p.viewportSize();
  for (const [width, height] of [
    [360, 740],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForFunction((w) => innerWidth === w, width);
    await snap(p, `ticket-${width}`);
    const box = await p.evaluate(() => {
      const el = document.getElementById("sheet"),
        b = document.getElementById("apply-paint").getBoundingClientRect();
      return {
        over: el.scrollWidth - el.clientWidth,
        paint: b.bottom,
        screen: innerHeight,
      };
    });
    assert.ok(box.over === 0 && box.paint <= box.screen, JSON.stringify(box));
  }
  await p.setViewportSize(initial);
  await p.locator("#apply-paint").click();
  assert.equal(
    await p.locator("#apply-paint").getAttribute("aria-pressed"),
    "true",
  );
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.locator("#pass-open").click();
  await p.locator("#page-garage").click();
  const paint = p.locator(`[data-paint="${id}"]`),
    pass = p.locator(`[data-tour="${id}"]`);
  assert.match(await pass.innerText(), /★/);
  assert.equal(await paint.getAttribute("aria-pressed"), "true");
  const last = p.locator(`details[data-last="${id}"]`);
  await last.locator("summary").click();
  assert.equal(await last.locator("li").count(), 3);
  await paint.click();
  await p.locator("#pass-mode").click();
  assert.match(await pass.innerText(), /Unpunched/);
  assert.equal(await last.count(), 0);
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.locator("#pass-open").click();
  await p.locator("#page-garage").click();
  assert.equal(await paint.getAttribute("aria-pressed"), "true");
  await pass.click();
  assert.equal(await p.locator("#tour").inputValue(), id);
  console.log(
    JSON.stringify({
      base,
      renderer: paper ? "illustrated" : "3D",
      summary,
      selected: tour.paint,
      errors,
    }),
  );
  assert.deepEqual(errors, []);
  await c.close();
}
async function ordinary() {
  const [p, c] = await newPage(940, 620);
  assert.match(await p.locator("#role-hint").innerText(), /Peal/);
  await snap(p, "menu");
  await launch(p);
  await p.keyboard.press("e");
  await p.waitForFunction(() => document.querySelector("#skill").disabled);
  assert.match(await p.locator("#skill").innerText(), /Peal/i);
  await snap(p, "shift");
  await p.keyboard.press("Escape");
  await p.getByRole("heading", { name: "Paused", exact: true }).waitFor();
  const before = await position(p);
  await delay(300);
  assert.deepEqual((await position(p)).me, before.me);
  const full = p.getByRole("button", { name: "Fullscreen", exact: true });
  if (await full.isVisible()) {
    await full.click();
    await p
      .getByRole("button", { name: "Exit fullscreen", exact: true })
      .click();
  }
  await p.locator("#resume").click();
  await win(p, true);
  assert.match(await p.locator("#earned").innerText(), /Bring Biscuit aboard/);
  await snap(p, "arrival");
  assert.match(await p.locator("#record").innerText(), /Best/);
  if (process.env.FULL_LINE === "1") {
    for (const id of Object.keys(lines).slice(1)) {
      await p.locator("#next").click();
      await p.locator("#hud").waitFor();
      assert.equal(await p.locator("#line").inputValue(), id);
      assert.equal(
        await p.locator("#count").innerText(),
        `0 / ${lines[id].route.length} bells`,
      );
      await snap(p, id);
      await win(p);
      await p
        .getByRole("heading", { name: "All aboard!", exact: true })
        .waitFor();
      assert.match(await p.locator("#record").innerText(), /Best/);
    }
    assert.ok(
      !(await p.locator("#next").isVisible()),
      "terminus has no phantom next level",
    );
  }
  await p.reload({ waitUntil: "domcontentloaded", timeout: 30000 });
  assert.match(await p.locator("#record").innerText(), /Best/);
  await p.locator("#pass-open").click();
  await p.locator("#page-ledger").click();
  assert.match(
    await p.locator('#pass-stations [data-line="mothline"]').innerText(),
    /Board the tram/,
  );
  assert.ok(
    (await p
      .locator('#pass-stations [data-line="mothline"] .stamped')
      .count()) > 0,
  );
  assert.equal(
    await p.locator("#car-windows button").count(),
    Object.keys(lines).length,
  );
  await p.locator("#page-cat-car").click();
  const biscuit = p.locator("#car-windows [data-route=mothline]");
  assert.ok(await biscuit.evaluate((b) => b.classList.contains("aboard")));
  await biscuit.click();
  assert.equal(
    await p.locator("#car-story").textContent(),
    lines.mothline.stray.story,
  );
  await p.locator("#pass-mode").click();
  assert.equal(await p.locator("#car-windows .aboard").count(), 0);
  assert.equal(await p.locator("#pass-stations .stamped").count(), 0);
  await p.keyboard.press("Escape");
  await c.close();
  const [ph, pc] = await newPage(390, 844, true);
  await ph.locator("#role").selectOption("pip");
  await launch(ph, true);
  const cd = await pc.newCDPSession(ph);
  const bbox = async (id) => {
    const r = await ph.locator("#" + id).boundingBox();
    assert.ok(r);
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  };
  const a = await bbox("stick"),
    v = await bbox("swat"),
    de = await bbox("dash");
  const points = (...arr) =>
    arr.map(([id, x, y]) => ({ id, x, y, radiusX: 4, radiusY: 4 }));
  const send = (type, touchPoints) =>
    cd.send("Input.dispatchTouchEvent", { type, touchPoints });
  const ability = await bbox("skill");
  await send("touchStart", points([1, a.x, a.y]));
  await send("touchStart", points([1, a.x, a.y], [2, ability.x, ability.y]));
  await ph.waitForFunction(() => document.querySelector("#skill").disabled);
  assert.match(await ph.locator("#skill").innerText(), /Mend/i);
  await send("touchEnd", []);
  const at = (await position(ph)).me;
  await send("touchStart", points([1, a.x, a.y], [2, v.x, v.y]));
  await send("touchMove", points([1, a.x + 29, a.y], [2, v.x, v.y]));
  await ph.waitForFunction((x) => {
    let r = document.querySelector("#keeper").getBoundingClientRect();
    return r.x + r.width / 2 > x + 8;
  }, at[0]);
  await send("touchEnd", []);
  await ph.waitForFunction(() =>
    document.querySelector("#goal").textContent.includes("Dash now"),
  ); // If the previous walk faced outwards, aim the first dash toward the emitter.
  let caught = false;
  for (let attempt = 0; attempt < 4 && !caught; attempt++) {
    const vpos = await position(ph);
    const dx = vpos.go[0] - vpos.me[0],
      dz = (vpos.go[1] - vpos.me[1]) * 1.5,
      mag = Math.hypot(dx, dz) || 1;
    await send("touchStart", points([1, a.x, a.y]));
    await send(
      "touchMove",
      points([1, a.x + (30 * dx) / mag, a.y + (30 * dz) / mag]),
    );
    await send(
      "touchStart",
      points(
        [1, a.x + (30 * dx) / mag, a.y + (30 * dz) / mag],
        [2, de.x, de.y],
      ),
    );
    await delay(110);
    await send("touchEnd", []);
    await delay(130);
    caught = /Carry/.test((await position(ph)).task);
    if (!caught)
      await ph.waitForFunction(() =>
        document.querySelector("#goal").textContent.includes("Dash now"),
      );
  }
  assert.ok(caught, "caught a real sound wave using the stick and Dash");
  await snap(ph, "phone");
  await send("touchStart", points([1, a.x, a.y]));
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline && (await position(ph)).mode === "play") {
    const vp = await position(ph),
      x = vp.go[0] - vp.me[0],
      z = (vp.go[1] - vp.me[1]) * 1.5,
      mag = Math.hypot(x, z) || 1;
    await send(
      "touchMove",
      points([1, a.x + (31 * x) / mag, a.y + (31 * z) / mag]),
    );
    await delay(75);
  }
  await send("touchEnd", []);
  const hint = await ph.locator("#guide-copy").boundingBox();
  await send("touchStart", points([1, hint.x + 12, hint.y + hint.height / 2]));
  await delay(700);
  await send("touchEnd", []);
  assert.equal(
    await ph.evaluate(() => getSelection().toString()),
    "",
    "holding menu text must not select it on touch",
  );
  await ph.locator("#shelf-relics").tap();
  assert.ok(await ph.locator("#mitt").isVisible());
  await ph.locator("#shelf-kit").tap();
  assert.ok(await ph.locator("#magnet").isVisible());
  await ph.locator("#shelf-charms").tap();
  await ph.locator("#comet").tap();
  assert.match(await ph.locator("#count").innerText(), /1 \/ 3/);
  await ph.setViewportSize({ width: 844, height: 390 });
  await ph.locator("#pause").tap();
  await ph.locator("#resume").tap();
  await snap(ph, "landscape");
  assert.ok(await ph.locator("#dash").isVisible());
  await pc.close();
  const [flat, fc] = await newPage(760, 550, false, true);
  await flat.locator("#line").selectOption("pier");
  await flat.locator("#role").selectOption("nox");
  await launch(flat, false, true);
  await flat.locator("#skill").click();
  await flat.waitForFunction(() => document.querySelector("#skill").disabled);
  assert.match(await flat.locator("#skill").innerText(), /Hush/i);
  await flat.keyboard.press("Escape");
  await flat.locator("#restart").click();
  await flat.locator("#hud").waitFor();
  await fc.close();
  const night = await checkNight(base);
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      base,
      night,
      renderer: paper ? "illustrated" : "3D",
      desktop:
        "Biscuit boarded, two charms purchased, solo portrait survives reload",
      touch:
        "simultaneous movement and swing, caught and delivered a note, picked a kit, rotated and resumed",
      fallback: "without WebGL: start, pause, restart",
      stationsCompleted:
        process.env.FULL_LINE === "1" ? Object.keys(lines).length : 1,
      pageErrors: errors,
    }),
  );
}
try {
  if (process.env.POST) {
    const { postCheck } = await import("./post-check.mjs");
    await postCheck({
      newPage,
      launch,
      position,
      delay,
      snap,
      errors,
      base,
      paper,
    });
  } else if (process.env.POLISH) {
    const { polish } = await import("./polish-check.mjs");
    await polish({ newPage, launch, snap, win, errors, base });
  } else if (process.env.TOUR) await rideExpress(process.env.TOUR);
  else await ordinary();
} finally {
  await browser.close();
  if (server) await new Promise((ok) => server.close(ok));
}
