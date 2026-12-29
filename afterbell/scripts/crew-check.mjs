import { chromium } from "playwright";
import assert from "node:assert/strict";
import { makeDepot } from "../server/depot.js";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { once } from "node:events";
const root = fileURLToPath(new URL("../dist/", import.meta.url));
let base = process.env.BASE,
  d;
if (!base) {
  d = makeDepot({
    fallback: async (req, res) => {
      const u = new URL(req.url, "http://localhost");
      const n = u.pathname === "/" ? "/index.html" : u.pathname;
      if (!/^\/[a-zA-Z0-9/_.-]+$/.test(n) || n.includes(".."))
        return res.writeHead(404).end();
      try {
        const b = await readFile(path.join(root, n));
        const mime = {
          ".js": "text/javascript",
          ".css": "text/css",
          ".html": "text/html",
          ".webp": "image/webp",
        };
        res.writeHead(200, {
          "Content-Type": mime[path.extname(n)] || "text/plain",
        });
        res.end(b);
      } catch {
        res.writeHead(404).end();
      }
    },
  });
  d.http.listen(0, "127.0.0.1");
  await once(d.http, "listening");
  base = "http://127.0.0.1:" + d.http.address().port + "/";
}
const b = await chromium.launch({
  args: [
    ...(process.env.PAPER ? ["--disable-webgl", "--disable-gpu"] : []),
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const errors = [];
async function open(touch = false) {
  const c = await b.newContext({
      viewport: { width: 910, height: 610 },
      deviceScaleFactor: Number(process.env.QA_DPR || 1),
      hasTouch: touch,
      isMobile: touch,
    }),
    p = await c.newPage();
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base);
  if ((await p.locator("#sound").getAttribute("aria-pressed")) === "true")
    await p.locator("#sound").click();
  return p;
}
const delay = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function driver(p, rescue = true) {
  const held = new Set();
  const key = async (k, want) => {
    if (want && !held.has(k)) {
      await p.keyboard.down(k);
      held.add(k);
    } else if (!want && held.has(k)) {
      await p.keyboard.up(k);
      held.delete(k);
    }
  };
  return {
    p,
    key,
    async stop() {
      for (const k of [...held]) await key(k, false);
    },
    async see() {
      return p.evaluate((rescue) => {
        const id = (s) => document.getElementById(s);
        const point = (s) => {
          const r = id(s).getBoundingClientRect();
          return [r.x + r.width / 2, r.y + r.height];
        };
        return {
          mode: id("sheet").hidden ? "play" : id("title").textContent,
          task: id("goal").textContent,
          me: point("keeper"),
          goal:
            rescue &&
            !id("cat-marker").hidden &&
            /Carry/.test(id("goal").textContent)
              ? point("cat-marker")
              : point("beacon"),
          lit: id("count").textContent,
          sand: id("hourglass").hidden ? null : point("hourglass"),
          clue: id("job-marker").hidden ? null : id("job-marker").textContent,
          job: point("job-marker"),
          lights: id("marks").dataset.lights,
          first: id("lamp-a").classList.contains("kindled"),
          a: point("lamp-a"),
          b: point("lamp-b"),
          mail: id("marks").dataset.mail,
          letter: point("mail-marker"),
          box: point("box-marker"),
        };
      }, rescue);
    },
    async steer(v, allowSwat) {
      if (v.mode !== "play") {
        await this.stop();
        return;
      }
      const move = /Carry|Board|Dash now|Stand by|Swing/.test(v.task),
        dx = v.goal[0] - v.me[0],
        dz = v.goal[1] - v.me[1];
      await key("j", allowSwat);
      for (const [k, w] of [
        ["a", dx < -7],
        ["d", dx > 7],
        ["w", dz < -7],
        ["s", dz > 7],
      ])
        await key(k, move && w);
      if (/Dash now/.test(v.task)) await p.keyboard.press("Space");
    },
  };
}
async function trip() {
  const host = await open();
  const express = process.env.TOUR === "milk";
  if (express) {
    await host.locator("#service").click();
    await host.locator("#tour").selectOption("milk");
  }
  await host.locator("#role").selectOption("nox");
  await host.locator("#rule").selectOption("cargo");
  await host.locator("#co-op").click();
  await host.locator("#create").click();
  await host.locator("#launch").waitFor();
  const id = await host.locator("#depot").getAttribute("data-room");
  assert.ok(id);
  const guest = await open();
  await guest.locator("#role").selectOption("pip");
  await guest.locator("#co-op").click();
  const listing = guest.locator(`button[data-join="${id}"]`);
  assert.match(await listing.innerText(), /Heavy Mail/);
  if (express) assert.match(await listing.innerText(), /Milk Run/);
  await listing.click();
  await guest.locator("#leave-crew").waitFor();
  assert.match(await guest.locator("#depot-note").innerText(), /Heavy Mail/);
  if (express)
    assert.match(await guest.locator("#depot-note").innerText(), /Milk Run/);
  await host.locator("#launch:enabled").click();
  for (const p of [host, guest]) {
    await p.locator("#hud").waitFor();
    assert.match(await p.locator("#crew-state").innerText(), /2 keepers/);
    assert.match(await p.locator("#night").innerText(), /Heavy Mail/);
    if (process.env.PAPER)
      assert.match(
        await p.locator("canvas").getAttribute("aria-label"),
        /Illustrated/,
      );
  }
  assert.match(await host.locator("#skill").innerText(), /Hush/i);
  assert.match(await guest.locator("#skill").innerText(), /Mend/i);
  await guest.keyboard.press("e");
  await guest.waitForFunction(() => document.querySelector("#skill").disabled);
  assert.ok(await host.locator("#skill").isEnabled());
  await host.keyboard.press("e");
  await host.waitForFunction(() => document.querySelector("#skill").disabled);
  const actors = [await driver(host), await driver(guest)];
  const stop = Date.now() + 105000;
  let free = false,
    paid = false,
    won = false;
  let last = [];
  while (Date.now() < stop) {
    assert.deepEqual(errors, []);
    last = await Promise.all(actors.map((a) => a.see()));
    if (last.every((v) => v.mode === "All aboard!")) {
      won = true;
      break;
    }
    assert.ok(
      !last.some((v) => v.mode === "Shift over"),
      "crew wiped: " + JSON.stringify(last),
    );
    await Promise.all(actors.map((a, i) => a.steer(last[i], paid)));
    if (last.every((v) => v.mode === "Keeper’s kit") && !free) {
      for (const page of [host, guest])
        assert.match(
          await page.locator("#pet-ticket").innerText(),
          /Biscuit is safe/,
        );
      assert.ok(await guest.locator("#nine").isDisabled());
      await guest.locator("#shelf-tools").click();
      assert.ok(await guest.locator("#sweep").isDisabled());
      await host.locator("#nine").click();
      free = true;
    }
    if (last.every((v) => v.mode === "Fare shop") && !paid) {
      assert.ok(await guest.locator("#milk").isDisabled());
      assert.match(await host.locator("#guide-copy").innerText(), /6 fares/);
      assert.ok(!(await guest.locator("#leave-shop").isVisible()));
      await host.locator("#milk").click();
      for (const page of [host, guest])
        await page.waitForFunction(() =>
          document.getElementById("milk").textContent.includes("Owned"),
        );
      assert.match(
        await guest.locator("#guide-copy").innerText(),
        /3 shared fares/,
      );
      await host.locator("#encore").click();
      for (const page of [host, guest]) {
        await page.locator("#hud").waitFor();
        assert.match(await page.locator("#fares").innerText(), /^0 fare/);
      }

      paid = true;
    }

    await delay(55);
  }
  await Promise.all(actors.map((a) => a.stop()));
  assert.ok(
    won && free && paid,
    "shared trip did not finish: " + JSON.stringify({ won, free, paid, last }),
  );
  for (const page of [host, guest]) {
    assert.match(await page.locator("#earned").innerText(), /Board the tram/);
    assert.match(
      await page.locator("#earned").innerText(),
      /Bring Biscuit aboard/,
    );
    assert.ok(
      await page.evaluate(
        () =>
          JSON.parse(
            localStorage.getItem("afterbell:crew:pass:mothline"),
          ).includes("rescue") &&
          !localStorage.getItem("afterbell:pass:mothline"),
      ),
    );
    assert.equal(
      await page.evaluate(
        () => Number(localStorage.getItem("afterbell:crew:best:mothline")) > 0,
      ),
      !express,
    );
    assert.ok(
      await page.evaluate(() => !localStorage.getItem("afterbell:best")),
    );
    if (express)
      assert.match(await page.locator("#stub").innerText(), /Milk Run/);
  }
  const totals = await Promise.all(
    [host, guest].map(async (p) =>
      express
        ? Number(
            (await p.locator("#stub-total").textContent())
              .split(" ")[0]
              .replaceAll(",", ""),
          )
        : p.evaluate(() =>
            Number(localStorage.getItem("afterbell:crew:score:mothline")),
          ),
    ),
  );
  assert.ok(totals[0] > 0 && totals[1] === totals[0]);
  await host.locator("#next").click();
  await guest.waitForFunction(() =>
    document
      .querySelector("#line-label")
      .textContent.includes("CHIME EXCHANGE"),
  );
  assert.match(await guest.locator("#night").innerText(), /Heavy Mail/);
  if (express) {
    for (const page of [host, guest]) {
      assert.match(await page.locator("#line-label").innerText(), /2\/3/);
      await page.locator("#pause").click();
      assert.match(
        await page.locator("#story").innerText(),
        /Nine lives · Milk glass · Encore pin/,
      );
      await page.locator("#resume").click();
    }
  }
  await host.locator("#pause").click();
  await host.locator("#menu").click();
  await guest.waitForFunction(() =>
    document.querySelector("#crew-state").textContent.startsWith("1 keeper"),
  );
  await guest.locator("#pause").click();
  await guest.locator("#menu").click();
  assert.ok(await guest.locator("#start").isVisible());
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      base,
      publicJoin: true,
      carriedGear: express,
      roles: ["nox", "pip"],
      independentSkills: true,
      crewStamp: true,
      rescue: "Biscuit",
      charms: ["nine", "milk", "encore"],
      sharedScore: totals[0],
      rule: "Heavy Mail",
      twoKeepersBoarded: true,
      sharedGearAndShop: true,
      nextStation: true,
      hostHandoff: true,
      pageErrors: errors,
    }),
  );
}
async function rush() {
  const host = await open();
  await host.locator("#plan-open").click();
  for (const id of ["tiger", "owl", "stride", "lining"])
    await host.locator(`[data-pin="${id}"]`).click();
  await host.locator("#pass-close").click();
  await host.locator("#rush").click();
  await host.selectOption("#role", "vesper");
  await host.locator("#co-op").click();
  await host.locator("#create").click();
  await host.locator("#launch").waitFor();
  const id = await host.locator("#depot").getAttribute("data-room");
  assert.ok(id);
  const guest = await open();
  await guest.selectOption("#role", "bellguard");
  await guest.locator("#co-op").click();
  const listing = guest.locator(`button[data-join="${id}"]`);
  assert.match(await listing.innerText(), /Curtain Call/);
  await listing.click();
  await guest.locator("#leave-crew").waitFor();
  assert.match(await guest.locator("#depot-note").innerText(), /Vesper/);
  await host.locator("#launch:enabled").click();
  const group = [host, guest];
  for (const page of group) {
    await page.locator("#hud").waitFor();
    assert.match(
      await page.locator("#guardian").innerText(),
      /Regent.*Masked.*7 HP/i,
    );
  }
  const actors = await Promise.all(group.map((p) => driver(p, false)));
  await host.keyboard.press("e");
  await host.waitForFunction(() => document.querySelector("#skill").disabled);
  assert.ok(await guest.locator("#skill").isEnabled());
  let free = false,
    paid = false,
    sawOpening = false,
    won = false,
    last;
  const end = Date.now() + 65000;
  while (Date.now() < end) {
    assert.deepEqual(errors, []);
    last = await Promise.all(actors.map((d) => d.see()));
    const all = (m) => last.every((v) => v.mode === m);
    if (all("All aboard!")) {
      won = true;
      break;
    }
    assert.ok(!last.some((v) => v.mode === "Shift over"), JSON.stringify(last));
    sawOpening ||= last.every((v) => /Swing/.test(v.task));
    await Promise.all(actors.map((a, i) => a.steer(last[i], true)));
    if (!free && all("Keeper’s kit")) {
      assert.equal(
        await host.locator("#shelf-picks").getAttribute("aria-pressed"),
        "true",
      );
      assert.equal(await guest.locator("#shelf-picks").isVisible(), false);
      assert.match(await host.locator("#stride").innerText(), /1\.12 → 0\.56s/);
      await guest.locator("#shelf-masks").click();
      assert.ok(await guest.locator("#tiger").isDisabled());
      await host.locator("#tiger").click();
      free = true;
    }
    if (!paid && all("Fare shop")) {
      assert.equal(
        await host.locator("#shelf-picks").getAttribute("aria-pressed"),
        "true",
      );
      await guest.locator("#shelf-masks").click();
      assert.ok(await guest.locator("#owl").isDisabled());
      assert.ok(await host.locator("#tiger").isDisabled());
      await host.locator("#owl").click();
      // A final purchase can paint Owned one round trip before automatic continuation.
      // Click only if the host actually has another affordable option on some shelf.
      const exit = await host.waitForFunction(() => {
        if (document.querySelector("#sheet").hidden) return "automatic";
        if (
          document.querySelector("#owl").textContent.includes("Owned") &&
          document.querySelector("#tools button:enabled")
        )
          return "manual";
        return false;
      });
      const exitMode = await exit.jsonValue();
      if (exitMode === "manual") await host.locator("#leave-shop").click();
      for (const page of group) await page.locator("#hud").waitFor();
      console.log(
        "Owl purchase confirmed on both clients; shop exit:",
        exitMode,
      );
      paid = true;
    }
    await delay(55);
  }
  await Promise.all(actors.map((d) => d.stop()));
  assert.ok(
    free && paid && sawOpening && won,
    JSON.stringify({ last, free, paid, sawOpening, won }),
  );
  const totals = await Promise.all(
    group.map((page) => page.locator("#stub-total").innerText()),
  );
  assert.equal(totals[0], totals[1]);
  assert.match(totals[0], /pts/);
  for (const page of group) {
    assert.match(
      await page.locator("#guide-copy").innerText(),
      /2 masks broken.*Guardian down/,
    );
    assert.ok(
      await page.evaluate(
        () =>
          !localStorage.getItem("afterbell:crew:score:pier") &&
          !localStorage.getItem("afterbell:crew:tour:curtain"),
      ),
    );
  }
  await host.locator("#next").click();
  for (const page of group) {
    await page.waitForFunction(() =>
      document
        .querySelector("#line-label")
        .textContent.includes("CROWN OBSERVATORY"),
    );
    await page.locator("#pause").click();
    assert.match(
      await page.locator("#story").innerText(),
      /Tiger mask · Owl mask/,
    );
  }
  await guest.locator("#resume").click();
  await host.locator("#menu").click();
  await guest.waitForFunction(() =>
    document.querySelector("#crew-state").textContent.startsWith("1 keeper"),
  );
  await guest.locator("#pause").click();
  await guest.locator("#menu").click();
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      base,
      ticket: "Curtain Call",
      totals,
      sawOpening,
      won,
      carriedMasks: paid,
      localPicks: true,
      hostLeft: true,
      errors,
    }),
  );
}
async function postRun() {
  const host = await open();
  await host.selectOption("#role", "wren");
  await host.selectOption("#line", "cloudpost");
  await host.locator("#co-op").click();
  await host.locator("#create").click();
  await host.locator("#launch").waitFor();
  const id = await host.locator("#depot").getAttribute("data-room");
  assert.ok(id);
  const guest = await open();
  await guest.selectOption("#role", "bellguard");
  await guest.locator("#co-op").click();
  const room = guest.locator(`[data-join="${id}"]`);
  assert.match(await room.innerText(), /Cloudpost/);
  await room.click();
  await host.locator("#launch:enabled").click();
  const pages = [host, guest],
    pair = await Promise.all(pages.map((p) => driver(p, false)));
  for (const p of pages) await p.locator("#hud").waitFor();
  await host.keyboard.press("e");
  await host.locator("#skill.returning").waitFor();
  assert.equal(await guest.locator("#skill-name").textContent(), "Shelter");
  await host.keyboard.press("e");
  await host.waitForFunction(() => document.getElementById("skill").disabled);
  let chose = false,
    posted = false,
    shop = false,
    shared = false,
    won = false,
    last;
  const until = Date.now() + 68000;
  while (Date.now() < until) {
    const frames = await Promise.all(pair.map((a) => a.see()));
    last = frames;
    const both = (mode) => frames.every((v) => v.mode === mode);
    if (both("All aboard!")) {
      won = true;
      break;
    }
    assert.ok(
      !frames.some((v) => v.mode === "Shift over"),
      JSON.stringify(frames),
    );
    if (both("Keeper’s kit") && !chose) {
      await Promise.all(pair.map((a) => a.stop()));
      await host.locator("#shelf-tools").click();
      await host.locator("#sweep").click();
      chose = true;
      continue;
    }
    if (both("Fare shop") && !shop) {
      await Promise.all(pair.map((a) => a.stop()));
      assert.ok(posted);
      assert.ok(parseInt(await host.locator("#guide-copy").innerText()) >= 6);
      await host.locator("#leave-shop").click();
      shop = true;
      continue;
    }
    if (chose && !posted) {
      shared ||=
        frames.some((v) => v.mail === "partner") &&
        frames.some((v) => v.mail === "carried");
      posted = frames.every((v) => v.mail === "sent");
      if (!posted) {
        for (const [i, v] of frames.entries()) {
          if (v.mode !== "play") continue;
          const carry = v.mail === "carried",
            fetch = v.mail === "ready" && i === 0;
          v.task = carry || fetch ? "Carry" : "Wait";
          v.goal = carry ? v.box : v.letter;
        }
      }
    }
    await Promise.all(pair.map((a, i) => a.steer(frames[i], true)));
    await delay(55);
  }
  assert.ok(chose && posted && shared && shop && won, JSON.stringify(last));
  const points = [];
  for (const page of pages) {
    assert.match(
      await page.locator("#earned").textContent(),
      /Post the blue letter/,
    );
    points.push(
      await page.evaluate(() =>
        Number(localStorage.getItem("afterbell:crew:score:cloudpost")),
      ),
    );
    assert.ok(
      await page.evaluate(
        () =>
          JSON.parse(
            localStorage.getItem("afterbell:crew:pass:cloudpost"),
          ).includes("post") &&
          !localStorage.getItem("afterbell:pass:cloudpost"),
      ),
    );
  }
  assert.ok(points[0] > 0 && points[0] === points[1]);
  for (const page of pages) {
    await page.locator("#menu").click();
    await page.locator("#pass-open").click();
    await page.locator("#page-postbag").click();
    await page.locator("#pass-mode").click();
    await page.locator("[data-mail=cloudpost]").click();
    assert.match(
      await page.locator("#letter-view").innerText(),
      /Return address/i,
    );
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ base, shared, posted, points, won, errors }));
}
try {
  if (process.env.WORKSHOP) {
    const { workshopCheck } = await import("./workshop-check.mjs");
    await workshopCheck({ open, driver, errors, base, delay });
  } else if (process.env.OT) {
    const { overtimeCheck } = await import("./overtime-check.mjs");
    await overtimeCheck({ open, driver, errors, base, delay });
  } else if (process.env.GLOW) {
    const { festival } = await import("./firefly-check.mjs");
    await festival({ open, driver, errors, base, delay });
  } else if (process.env.CLUB) {
    const { clubCheck } = await import("./club-check.mjs");
    await clubCheck({ open, driver, errors, base, delay });
  } else if (process.env.POST) await postRun();
  else if (process.env.TOUR === "curtain") await rush();
  else await trip();
} finally {
  await b.close();
  if (d) await d.stop();
}
