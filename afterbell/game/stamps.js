import { stationFor } from "./station.js";
import { letters } from "./post.js";
import { species } from "./bestiary.js";

export const chainGoal = 8;
export function challenges(line) {
  return {
    board: "Board the tram",
    express: `Finish in ${line.par}s or less`,
    chain: `Build a chain of ${chainGoal}`,
    ...(line.stray ? { rescue: `Bring ${line.stray.name} aboard` } : {}),
    ...(letters[line.id] ? { post: "Post the blue letter" } : {}),
    ...(line.lanterns ? { light: "Link both lanterns" } : {}),
    ...(line.guardian
      ? { guardian: `Defeat the ${species[line.guardian.kind].name}` }
      : { clean: "No hearts lost" }),
  };
}
export function earned(s) {
  if (s.phase !== "won") return [];
  const line = stationFor(s.line);
  const checks = {
    board: true,
    rescue: s.rescue?.safe === true,
    post: s.post?.sent === true,
    light: s.lamps?.lit === true,
    express: s.clock <= line.par,
    chain: s.bestChain >= chainGoal,
    guardian: s.guardianDefeated,
    clean: s.hits === 0,
  };
  // Carried equipment can help with passengers, lanterns and mail, but never sets a regular challenge record.
  return Object.keys(challenges(line)).filter(
    (k) =>
      checks[k] &&
      ((!s.trip && !s.run) ||
        k === "board" ||
        k === "rescue" ||
        k === "post" ||
        k === "light"),
  );
}
