import { sand, firstStop, lastStop, risks } from "../game/overtime.js";
// Unlike a three-stop express, only an explicit bank (or stop six) is a record.
export const rewards = {
  brass: { paint: "Brass Fox", body: 0xc7792b, roof: 0x4a283a, stops: 1 },
  bluehour: { paint: "Blue Hour", body: 0x364097, roof: 0x98ecf8, stops: 3 },
  daybreak: { paint: "Daybreak", body: 0xe46778, roof: 0xffcd74, stops: 6 },
};
export const prizeFor = (n) =>
  Object.keys(rewards)
    .filter((k) => rewards[k].stops <= n)
    .at(-1);
const positive = (n) => Number.isSafeInteger(n) && n > 0;
function valid(rows) {
  return (
    Array.isArray(rows) &&
    rows.length > 0 &&
    rows.length <= lastStop &&
    rows[0]?.line === firstStop &&
    rows.every(
      (r, i) =>
        r &&
        typeof r.line === "string" &&
        Object.hasOwn(sand, r.line) &&
        positive(r.score) &&
        positive(r.ms) &&
        typeof r.cat === "boolean" &&
        typeof r.sand === "boolean" &&
        (i === 0
          ? r.key === "start" && r.rule === "standard"
          : (r.key === "cruise" && r.rule === "standard") ||
            (r.key === "dare" && risks.includes(r.rule))),
    ) &&
    new Set(rows.map((r) => r.line)).size === rows.length
  );
}
const sum = (rows) => rows.reduce((n, r) => n + r.score, 0);
export function purse(read, write) {
  const key = (crew) => `afterbell:${crew ? "crew:" : ""}overtime`;
  function overtime(crew = false) {
    const r = read(key(crew));
    if (
      !positive(r?.best) ||
      !positive(r.longest) ||
      r.longest > lastStop ||
      !valid(r.last) ||
      r.longest < r.last.length ||
      r.best < sum(r.last)
    )
      return { best: 0, longest: 0, last: [] };
    return {
      best: r.best,
      longest: r.longest,
      last: r.last.map((row) => ({ ...row })),
    };
  }
  function save(s) {
    const r = s.run;
    if (
      s.phase !== "won" ||
      r?.banked !== true ||
      !valid(r.log) ||
      r.total !== sum(r.log)
    )
      return;
    const crew = !!s.you,
      old = overtime(crew);
    write(key(crew), {
      best: Math.max(old.best, r.total),
      longest: Math.max(old.longest, r.log.length),
      last: r.log.map((row) => ({ ...row })),
    });
  }
  function unlocked(id) {
    return (
      typeof id === "string" &&
      Object.hasOwn(rewards, id) &&
      Math.max(overtime().longest, overtime(true).longest) >= rewards[id].stops
    );
  }
  return { overtime, save, unlocked };
}
