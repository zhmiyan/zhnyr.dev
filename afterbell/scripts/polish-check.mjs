import assert from "node:assert/strict";
export async function polish({ newPage, launch, snap, win, errors, base }) {
  const cues = [];
  for (const touch of [false, true]) {
    const [p, c] = await newPage(touch ? 390 : 980, touch ? 844 : 650, touch);
    const act = async (sel) => p.locator(sel)[touch ? "tap" : "click"]();
    assert.ok(await p.locator("#plan-open").isVisible(), "menu kit shortcut");
    await act("#plan-open");
    assert.equal(await p.locator("[data-pin]").count(), 24);
    for (const k of ["fox", "stride", "owl", "sweep"])
      await act(`[data-pin="${k}"]`);
    await act('[data-pin="ward"]');
    assert.match(await p.locator("#pin-count").innerText(), /4\/4/);
    await act("#pass-close");
    await p.reload({ waitUntil: "domcontentloaded" });
    await act("#pass-open");
    await act("#page-planner");
    assert.equal(await p.locator("[data-pin][aria-pressed=true]").count(), 4);
    await snap(p, touch ? "planner-phone" : "planner");
    for (const id of ["garage", "ledger", "bestiary", "cat-car"]) {
      await act("#page-" + id);
      assert.ok(await p.locator("#" + id).isVisible());
    }
    await act("#pass-close");
    await act("#rush");
    await p.selectOption("#role", "vesper");
    await launch(p, touch);
    await p.locator("#signal").waitFor();
    const text = await p.locator("#risk").innerText();
    assert.match(text, /Flare.*Step out/);
    cues.push(text);
    await snap(p, touch ? "thumb-signal" : "signal");
    if (touch) await act("#dash");
    else await p.keyboard.press("Space");
    const dash = p.locator(touch ? "#dash-thumb" : "#dash-time");
    await p.waitForFunction(() =>
      document.getElementById("dash-time").textContent.endsWith("s"),
    );
    assert.match(await dash.innerText(), /s$/);
    await act("#skill");
    await p.waitForFunction(() => document.getElementById("skill").disabled);
    assert.ok(await p.locator("#skill").isDisabled());
    await p.waitForFunction(
      () => document.getElementById("dash-time").textContent === "Ready",
    );
    assert.ok(await p.locator("#skill").isDisabled());
    if (touch) await p.setViewportSize({ width: 844, height: 390 });
    await act("#pause");
    assert.match(await p.locator("#stub").innerText(), /Curtain Call/);
    await act("#menu");
    await c.close();
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ base, cues, dodge: true, errors }));
}
