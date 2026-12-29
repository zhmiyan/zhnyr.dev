import { pairs } from "../game/workshop.js";
import { sand, firstStop, lastStop, risks } from "../game/overtime.js";
import { jobs as club, actions } from "../game/club.js";
import { letters } from "../game/post.js";
import { tours as services } from "../game/express.js";
import assert from "node:assert/strict";
import { lines as stations, edge, dist, gate } from "../game/station.js";
import { classes as roster, upgrades } from "../game/loadout.js";
import { skills, effects } from "../game/skills.js";
import { rules } from "../game/rules.js";
import { species, attacks } from "../game/bestiary.js";

// Run before the build touches dist. None of this module is served to browsers.
export function validate({
  lines = stations,
  classes = roster,
  tours = services,
  post = letters,
  jobs = club,
  clocks = sand,
  blueprints = pairs,
} = {}) {
  const positive = (n) => Number.isFinite(n) && n > 0;
  const list = (a) => Array.isArray(a) && a.length > 0;
  function link(table, key, id) {
    assert.ok(
      typeof key === "string" && Object.hasOwn(table, key),
      `${id}: unknown reference ${key}`,
    );
  }
  for (const table of [
    lines,
    tours,
    classes,
    skills,
    upgrades,
    species,
    attacks,
    rules,
  ]) {
    for (const id of Object.keys(table))
      assert.match(id, /^[a-z][a-z0-9-]{0,31}$/);
  }
  for (const [id, rule] of Object.entries(rules)) {
    assert.equal(rule.id, id);
    assert.ok(
      rule.name &&
        rule.detail &&
        [rule.score, rule.speed, rule.spawn, rule.carry].every(positive),
      id,
    );
    assert.ok(rule.deadline === 0 || positive(rule.deadline), id);
    assert.equal(typeof rule.fragile, "boolean");
  }
  for (const [id, move] of Object.entries(attacks)) {
    assert.ok(
      [move.range, move.radius, move.windup, move.rest].every(positive),
      id,
    );
    assert.ok(["target", "self", undefined].includes(move.at), id);
    if (move.lock !== undefined)
      assert.ok(
        move.shape === "disc" && positive(move.lock) && move.lock < move.windup,
        `${id}: the spotlight needs time to follow and lock`,
      );
    if (move.inner !== undefined)
      assert.ok(
        move.shape === "disc" &&
          positive(move.inner) &&
          move.inner < move.radius,
        `${id}: inner radius must be positive and smaller than the disc`,
      );
    assert.ok(
      move.shape === "disc" ||
        (move.shape === "lane" &&
          positive(move.duration) &&
          positive(move.distance)),
      id,
    );
  }
  for (const [id, mob] of Object.entries(species)) {
    assert.ok(
      list(mob.pattern) &&
        [mob.hp, mob.speed, mob.scale, mob.fares].every(positive) &&
        Number.isInteger(mob.hp),
      id,
    );
    for (const key of mob.pattern) link(attacks, key, id);
  }
  for (const [id, skill] of Object.entries(skills)) {
    link(effects, skill.effect, id);
    assert.ok(positive(skill.cooldown) && positive(skill.radius), id);
    if (
      [
        "stun",
        "shield",
        "sprint",
        "parry",
        "address",
        "foxfire",
        "deploy",
      ].includes(skill.effect)
    )
      assert.ok(positive(skill.duration), id);
    if (skill.effect === "deploy")
      assert.ok(["sentry", "double"].includes(skill.kind), id);
    if (skill.effect === "heal")
      assert.ok(positive(skill.amount) && Number.isInteger(skill.amount), id);
  }
  for (const [id, role] of Object.entries(classes)) {
    link(skills, role.skill, id);
    assert.ok(
      Object.values(role.stats ?? {}).every(positive) &&
        Number.isInteger(role.stats?.maxHp ?? 4),
      id,
    );
  }
  for (const [id, item] of Object.entries(upgrades))
    assert.ok(positive(item.price) && typeof item.apply === "function", id);
  const parts = new Set();
  for (const [id, b] of Object.entries(blueprints)) {
    assert.ok(
      /^[a-z][a-z0-9]*$/.test(id) &&
        b?.name &&
        b.detail &&
        Array.isArray(b.items) &&
        b.items.length === 2,
      `pair ${id}`,
    );
    for (const part of b.items) {
      link(upgrades, part, `pair ${id}`);
      assert.ok(!parts.has(part), `pair ${id}: repeated part`);
      parts.add(part);
    }
  }
  for (const [id, line] of Object.entries(lines)) {
    assert.equal(line.id, id);
    assert.ok(
      positive(line.par) &&
        positive(line.speed) &&
        list(line.beats) &&
        line.beats.every(positive),
      id,
    );
    assert.ok(
      list(line.route) &&
        list(line.sources) &&
        line.waves.length === line.route.length,
      `${id}: one wave per bell`,
    );
    for (const point of [
      ...line.route,
      ...line.sources,
      ...(line.guardian ? [line.guardian] : []),
      ...(line.stray ? [line.stray] : []),
    ]) {
      assert.ok(
        [point.x, point.z].every(Number.isFinite) &&
          Math.abs(point.x) <= edge.x &&
          Math.abs(point.z) <= edge.z,
        `${id}: outside platform`,
      );
    }
    if (line.duet !== undefined) {
      assert.equal(typeof line.duet, "boolean", id);
      if (line.duet)
        assert.equal(
          line.sources.length,
          2,
          `${id}: a duet needs exactly two clocks`,
        );
    }
    if (line.stray) {
      const { name, story, coat, bib } = line.stray;
      assert.ok(
        [name, story].every((s) => typeof s === "string" && s.trim()),
        id,
      );
      assert.ok(
        [coat, bib].every(
          (c) => Number.isInteger(c) && c >= 0 && c <= 0xffffff,
        ),
        id,
      );
      assert.ok(
        [...line.route, ...line.sources].every(
          (p) => dist(p, line.stray) > 2.3,
        ),
        `${id}: separate rescue from mandatory targets`,
      );
    }
    for (const bell of line.route)
      assert.ok(
        bell.mark && bell.name && bell.short && positive(bell.pitch),
        id,
      );
    for (const wave of line.waves) {
      assert.ok(list(wave), id);
      for (const key of wave) link(species, key, id);
    }
    if (line.lanterns !== undefined) {
      const points = line.lanterns;
      assert.ok(
        Array.isArray(points) && points.length === 2,
        `${id}: two lanterns required`,
      );
      const other = [
        ...line.sources,
        ...line.route,
        gate,
        ...(line.stray ? [line.stray] : []),
      ];
      for (const lamp of points)
        assert.ok(
          lamp &&
            [lamp.x, lamp.z].every(Number.isFinite) &&
            Math.abs(lamp.x) <= edge.x &&
            Math.abs(lamp.z) <= edge.z &&
            other.every((p) => dist(lamp, p) > 1.9),
          `${id}: lantern position`,
        );
      const separation = dist(...points);
      assert.ok(
        separation > 4 && separation < 15,
        `${id}: lanterns need a reachable run`,
      );
    }
    if (line.guardian) link(species, line.guardian.kind, id);
  }
  for (const [id, letter] of Object.entries(post)) {
    link(lines, id, "mail");
    const l = lines[id];
    assert.ok(
      l.stray &&
        l.route.length > 1 &&
        [letter.title, letter.body].every(
          (v) => typeof v === "string" && v.trim(),
        ),
      `${id}: mail needs a sender, title and message`,
    );
    for (const p of [letter, letter.box])
      assert.ok(
        p &&
          [p.x, p.z].every(Number.isFinite) &&
          Math.abs(p.x) <= edge.x &&
          Math.abs(p.z) <= edge.z &&
          [
            ...l.route,
            ...l.sources,
            l.stray,
            gate,
            ...(l.lanterns ?? []),
          ].every((other) => dist(p, other) > 2.15),
        `${id}: mail placement`,
      );
    assert.ok(dist(letter, letter.box) > 4, `${id}: mail needs a journey`);
  }
  for (const [id, j] of Object.entries(jobs)) {
    link(lines, id, id);
    link(lines, j.line, id);
    const l = lines[j.line],
      m = post[j.line];
    assert.ok(
      id !== j.line &&
        lines[id].stray &&
        [j.title, j.request, j.thanks, j.trail].every(
          (v) => typeof v === "string" && v.trim(),
        ) &&
        Number.isInteger(j.color) &&
        j.color >= 0 &&
        j.color <= 0xffffff,
      `${id}: job details`,
    );
    const occupied = [
      ...l.sources,
      ...l.route,
      gate,
      ...(l.stray ? [l.stray] : []),
      ...(m ? [m, m.box] : []),
      ...(l.lanterns ?? []),
    ];
    assert.ok(list(j.clues) && j.clues.length === 3, `${id}: three clues`);
    for (const c of j.clues) {
      link(actions, c.action, id);
      assert.ok(
        [c.x, c.z].every(Number.isFinite) &&
          Math.abs(c.x) <= edge.x &&
          Math.abs(c.z) <= edge.z &&
          occupied.every((o) => dist(c, o) > 1.9),
        `${id}: clear clue placement`,
      );
      occupied.push(c);
    }
  }
  assert.ok(
    Object.hasOwn(clocks, firstStop) &&
      Object.keys(clocks).length >= 1 + 2 * (lastStop - 1),
    "Overtime needs enough distinct destinations",
  );
  for (const risk of risks) link(rules, risk, "Overtime");
  for (const [id, h] of Object.entries(clocks)) {
    link(lines, id, "Overtime");
    const l = lines[id],
      m = post[id];
    const occupied = [
      ...l.sources,
      ...l.route,
      gate,
      ...(l.stray ? [l.stray] : []),
      ...(m ? [m, m.box] : []),
      ...(l.lanterns ?? []),
      { x: 0, z: 3.3 },
      { x: 1.5, z: 2.6 },
      { x: -1.5, z: 2.6 },
    ];
    assert.ok(
      h &&
        [h.x, h.z].every(Number.isFinite) &&
        Math.abs(h.x) <= edge.x &&
        Math.abs(h.z) <= edge.z &&
        occupied.every((p) => dist(h, p) > 2.15),
      `${id}: hourglass placement`,
    );
  }
  for (const [id, tour] of Object.entries(tours)) {
    assert.ok(
      tour.name &&
        tour.paint &&
        [tour.body, tour.roof].every(
          (n) => Number.isInteger(n) && n >= 0 && n <= 0xffffff,
        ),
      id,
    );
    assert.ok(
      list(tour.stops) &&
        tour.stops.length === 3 &&
        new Set(tour.stops).size === 3,
      `${id}: need three different stops`,
    );
    for (const stop of tour.stops) {
      link(lines, stop, id);
      if (tour.festival)
        assert.ok(
          !tour.duel && lines[stop].lanterns,
          `${id}: ${stop} needs festival lanterns`,
        );
      if (tour.duel) {
        const l = lines[stop];
        assert.ok(
          l.guardian && species[l.guardian.kind].hp >= 2 && l.route.length > 2,
          `${id}: ${stop} needs a guardian and at least three bells`,
        );
      }
      assert.ok(lines[stop].stray, `${id}: ${stop} needs a passenger`);
    }
  }
}
