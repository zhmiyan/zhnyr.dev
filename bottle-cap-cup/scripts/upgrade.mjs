// PRIOR is an extracted v1.1.0 bottle-cap-cup with its own npm ci. Never names production.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { once } from "node:events";
const { PRIOR, CHROMIUM_EXECUTABLE_PATH } = process.env;
assert.ok(PRIOR, "Set PRIOR to the old game directory");
const before = pathToFileURL(resolve(PRIOR, "server/app.js")).href;
const origin = "http://127.0.0.1:17984";
const errors = [];
let app, browser;
async function serve(path) {
  const { makeServer } = await import(path);
  app = await makeServer({ origin });
  app.http.listen(17984, "127.0.0.1");
  await once(app.http, "listening");
}
try {
  await serve(before);
  browser = await chromium.launch({
    executablePath: CHROMIUM_EXECUTABLE_PATH,
    args: ["--disable-gpu", "--disable-webgl"],
  });
  const p = await browser.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(origin);
  assert.equal(await p.innerText("#version"), "v1.1.0");
  await p.click("#solo");
  await p.click("#launch");
  await p.waitForSelector("#result");
  await p.click("#leave");
  await p.click("#star-run");
  await p.click("#depart");
  await p.click("#launch");
  await p.waitForSelector("#result");
  await p.click("#leave");
  await p.selectOption("#foils", "1");
  const records = () =>
    p.evaluate(() => [
      localStorage.getItem("bottle-cap-cup:solo-v1"),
      localStorage.getItem("bottle-cap-cup:express-v1"),
    ]);
  const prior = await records();
  assert.ok(JSON.parse(prior[0])[0].score);
  assert.equal(JSON.parse(prior[1]).best.pier.shots, 1);
  await p.goto("about:blank");
  await app.stop();
  app = null;
  await serve("../server/app.js");
  await p.goto(origin);
  await p.waitForSelector("#hunt");
  assert.equal(await p.innerText("#version"), "v1.2.0");
  assert.equal(await p.inputValue("#foils"), "1");
  await p.click("#hunt");
  await p.click("#hunt-solo");
  await p.waitForSelector("#launch");
  for (const angle of [0, -19, 19]) {
    if (angle === 19) await p.click("#burst");
    await p.locator("#angle:enabled").evaluate((input, value) => {
      input.value = value;
      input.dispatchEvent(new Event("input"));
    }, angle);
    await p.click("#launch");
    if (angle !== 19)
      await p.waitForFunction(
        (n) =>
          document.querySelector("#board-mode").innerText.includes(`${n}/7`),
        angle === 0 ? 2 : 3,
      );
  }
  await p.waitForSelector("#trophy");
  await p.reload();
  await p.waitForSelector("#hunt");
  assert.deepEqual(await records(), prior);
  assert.equal(await p.inputValue("#foils"), "1");
  assert.equal(await p.innerText("#stamp-count"), "1 / 6");
  assert.match(await p.innerText("#hunt-count"), /1\/3/);
  assert.deepEqual(errors, []);
  console.log(
    "1.1.0 earned classic + stamp + Sapphire → 1.2.0 win + reload: records identical, foil equipped, one card",
  );
} finally {
  await browser?.close();
  await app?.stop();
}
