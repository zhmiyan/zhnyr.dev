import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync as read, existsSync } from "node:fs";
import { once } from "node:events";
import { makeServer } from "../server/app.js";

test("health, visible version, readme and newest release agree with the installed game", async (t) => {
  const installed = JSON.parse(read("package.json")).version,
    lock = JSON.parse(read("package-lock.json"));
  assert.equal(installed, lock.version);
  assert.equal(installed, lock.packages[""].version);
  const server = makeServer({ origin: "http://night.test" });
  server.http.listen(0, "127.0.0.1");
  await once(server.http, "listening");
  t.after(() => server.stop());
  const base = `http://127.0.0.1:${server.http.address().port}/`;
  assert.equal(
    (await fetch(base + "health")).headers.get("x-night-shift-version"),
    installed,
  );
  assert.ok((await (await fetch(base)).text()).includes("v" + installed));
  assert.ok(read("README.md", "utf8").includes("v" + installed));
  assert.ok(existsSync("RELEASES.md"));
  const releases = [
    ...read("RELEASES.md", "utf8").matchAll(/^## v(\d+\.\d+\.\d+)/gm),
  ].map((m) => m[1]);
  assert.equal(releases[0], installed);
  assert.equal(releases.at(-1), "1.0.0");
  for (const [i, s] of releases.entries())
    if (i)
      assert.ok(s.localeCompare(releases[i - 1], "en", { numeric: true }) < 0);
});
