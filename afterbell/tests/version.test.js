import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { protocol } from "../game/protocol.js";
import { makeDepot } from "../server/depot.js";
import { once } from "node:events";
const text = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
test("the Clockwork Workshop build, ledger, splash and both lock entries agree on a new version", () => {
  const { version } = JSON.parse(text("package.json")),
    lock = JSON.parse(text("package-lock.json"));
  assert.equal(version, "1.7.0");
  const ledger = [...text("TODO.md").matchAll(/^## v(\d+\.\d+\.\d+)/gm)].map(
    (m) => m[1],
  );
  assert.deepEqual(ledger.slice(0, 7), [
    version,
    "1.6.0",
    "1.5.0",
    "1.4.0",
    "1.3.0",
    "1.2.0",
    "1.1.0",
  ]);
  assert.equal(version, lock.version);
  assert.equal(lock.packages[""].version, version);
  for (const f of ["client/index.html", "TODO.md", "README.md"])
    assert.ok(text(f).includes("v" + version), f);
});
test("an upgraded depot announces its own installed version and requires the Clockwork Workshop protocol", async () => {
  const depot = makeDepot();
  try {
    depot.http.listen(0, "127.0.0.1");
    await once(depot.http, "listening");
    const v = await (
      await fetch("http://127.0.0.1:" + depot.http.address().port + "/health")
    ).json();
    assert.equal(v.protocol, protocol);
    assert.equal(protocol, 11);
    assert.equal(v.version, JSON.parse(text("package.json")).version);
  } finally {
    depot.stop();
  }
});
