// UI contract shared by desktop playthrough and rotated touch devices. No fullscreen permission is required.
import assert from "node:assert/strict";
export async function checkDiveView(p, touch = false) {
  await p.locator("#stage canvas").waitFor({ state: "visible" });
  await p.evaluate(
    () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  const v = await p.evaluate(() => {
    const b = document.querySelector("#stage canvas").getBoundingClientRect();
    return {
      x: b.x,
      y: b.y,
      w: b.width,
      h: b.height,
      vw: innerWidth,
      vh: innerHeight,
      docW: document.documentElement.scrollWidth,
      docH: document.documentElement.scrollHeight,
    };
  });
  assert.ok(
    Math.abs(v.x) < 2 &&
      Math.abs(v.y) < 2 &&
      Math.abs(v.w - v.vw) < 2 &&
      Math.abs(v.h - v.vh) < 2,
    `the dive must fill the viewport, got ${v.w}×${v.h} at (${v.x},${v.y}) in ${v.vw}×${v.vh}`,
  );
  assert.ok(
    v.docW <= v.vw + 1 && v.docH <= v.vh + 1,
    "no scrolling the page to play",
  );
  assert.ok(
    !(await p.locator("aside").isVisible()),
    "shore sidebar is not part of the dive",
  );
  assert.ok(
    !(await p.locator("#logbook").isVisible()),
    "log closed by default",
  );
  const targets = [
    "#log-toggle",
    "#face",
    "#pulse",
    ...(touch ? ["#stick", "#rise", "#sink"] : []),
  ];
  if (await p.locator("#interact").isVisible()) targets.push("#interact");
  for (const sel of targets) {
    assert.ok(
      await p.locator(sel).evaluate((el) => {
        const r = el.getBoundingClientRect(),
          hit = document.elementFromPoint(
            r.x + r.width / 2,
            r.y + r.height / 2,
          );
        return (
          r.width >= 44 &&
          r.height >= 44 &&
          r.x >= 0 &&
          r.y >= 0 &&
          r.right <= innerWidth + 1 &&
          r.bottom <= innerHeight + 1 &&
          el.contains(hit)
        );
      }),
      sel + " on screen and unobstructed",
    );
  }
  return v;
}
export async function openLog(p) {
  await p.locator("#log-toggle").click();
  await p.locator("#logbook[open]").waitFor();
}
export async function closeLog(p) {
  await p.locator("#close-log").click();
  await p.locator("#logbook").waitFor({ state: "hidden" });
}
export async function leaveWithFullscreen(p) {
  await openLog(p);
  const native = await p.locator("#native-full").isVisible();
  if (native) {
    const button = p.locator("#native-full");
    assert.equal(await button.innerText(), "Fullscreen");
    await button.click();
    await p.waitForFunction(() => !!document.fullscreenElement);
    const exit = p.getByRole("button", {
      name: "Exit fullscreen",
      exact: true,
    });
    await exit.click();
    await p.waitForFunction(() => !document.fullscreenElement);
    await p.getByRole("button", { name: "Fullscreen", exact: true }).click();
    await p.waitForFunction(() => !!document.fullscreenElement);
  }
  await p.locator("#leave").click();
  await p.locator("#solo").waitFor();
  assert.ok(
    (await p.evaluate(() => !document.fullscreenElement)) ||
      (await p
        .waitForFunction(() => !document.fullscreenElement, null, {
          timeout: 1500,
        })
        .then(
          () => true,
          () => false,
        )),
    "restore normal browser mode on shore",
  );
}
export async function inLog(p, id) {
  await openLog(p);
  await p.locator("#" + id).click();
  if (id !== "leave") await closeLog(p);
}
