import test from "node:test";
import assert from "node:assert/strict";
import { lines, nextLine, gate } from "../game/station.js";
import { skills } from "../game/skills.js";
import { classes } from "../game/loadout.js";
import { species } from "../game/bestiary.js";
import { newShift, tick, newCrew, tickCrew } from "../game/shift.js";

test("data-only one-bell stop, enemy, skill and character work together without engine changes", (t) => {
  const put = (obj, key, value) => {
    obj[key] = value;
    t.after(() => delete obj[key]);
  };
  put(skills, "clap", { ...skills.peal, radius: 20, cooldown: 4 });
  put(classes, "driver", { ...classes.keeper, skill: "clap" });
  put(species, "ember", { ...species.cinder, fares: 3 });
  put(lines, "teststop", {
    ...lines.mothline,
    id: "teststop",
    route: [lines.mothline.route[1]],
    waves: [["ember"]],
  });
  assert.equal(nextLine("cloudpost"), "teststop");
  for (const crew of [false, true]) {
    const s = crew
      ? newCrew("teststop", [{ slot: 1, role: "driver" }, { slot: 2 }])
      : newShift({ line: "teststop", role: "driver" });
    const step = (i = {}) => (crew ? tickCrew(s, { 1: i }) : tick(s, i));
    s.spawn = 0;
    step();
    assert.equal(s.enemies[0].kind, "ember");
    step({ skill: true });
    assert.equal(s.swats, 1);
    assert.equal(s.drops[0].value, 3);
    assert.equal(s.p.skillCool, 4);
    const actor = crew ? s.crew[0] : s;
    actor.note = true;
    Object.assign(s.p, lines.teststop.route[0]);
    step();
    assert.equal(s.phase, "boarding");
    for (const a of s.crew ?? [s]) Object.assign(a.p, gate);
    for (let i = 0; i < 65; i++) step();
    assert.equal(s.phase, "won");
  }
});

test("typos in content references or unreachable bells stop a release", async () => {
  const { validate } = await import("../scripts/validate.mjs");
  assert.doesNotThrow(() => validate());
  assert.throws(
    () =>
      validate({
        lines: {
          ...lines,
          pier: {
            ...lines.pier,
            waves: [["typo"], ...lines.pier.waves.slice(1)],
          },
        },
      }),
    /pier.*typo/,
  );
  assert.throws(
    () =>
      validate({
        classes: { ...classes, pip: { ...classes.pip, skill: "missing" } },
      }),
    /pip.*missing/,
  );
  assert.throws(
    () =>
      validate({
        lines: {
          ...lines,
          pier: {
            ...lines.pier,
            route: [
              { ...lines.pier.route[0], x: 24 },
              ...lines.pier.route.slice(1),
            ],
          },
        },
      }),
    /pier.*outside/,
  );
});
