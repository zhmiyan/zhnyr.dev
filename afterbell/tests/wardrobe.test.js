import assert from "node:assert/strict";
import test from "node:test";
import { makeKeeper } from "../client/models.js";
import { classes } from "../game/loadout.js";
test("a reused crew model changes uniform and only keeps its current accessory", () => {
  const k = makeKeeper();
  assert.equal(typeof k.dress, "function");
  for (const role of [
    "pip",
    "mica",
    "echo",
    "nox",
    "lumi",
    "vesper",
    "wren",
    "rook",
    "keeper",
    "courier",
    "bellguard",
    "pip",
  ]) {
    const uniform = classes[role];
    k.dress(uniform);
    assert.equal(k.coat.material.color.getHex(), uniform.color);
    assert.deepEqual(
      Object.keys(k.hats).filter((id) => k.hats[id].visible),
      uniform.costume ? [uniform.costume] : [],
    );
  }
});
test("the Starcaller, Duelist, Postrunner and Tinker wear distinct, multi-piece 3D costumes", () => {
  const k = makeKeeper();
  assert.notEqual(classes.lumi.costume, classes.rook.costume);
  for (const role of ["lumi", "rook", "vesper", "wren", "mica", "echo"]) {
    k.dress(classes[role]);
    const accessory = k.hats[classes[role].costume];
    assert.ok(accessory?.visible, role);
    assert.ok(accessory.children.filter((c) => c.isMesh).length >= 3);
    assert.equal(accessory.parent, k.body);
  }
});
