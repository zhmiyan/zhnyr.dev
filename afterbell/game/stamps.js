import { stationFor } from "./station.js";
import { species } from "./bestiary.js";

export const chainGoal = 8;
export function challenges(line) {
  return {
    board: "Board the tram",
    express: `Finish in ${line.par}s or less`,
    chain: `Build a chain of ${chainGoal}`,
    ...(line.stray ? { rescue: `Bring ${line.stray.name} aboard` } : {}),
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
    express: s.clock <= line.par,
    chain: s.bestChain >= chainGoal,
    guardian: s.guardianDefeated,
    clean: s.hits === 0,
  };
  // Carried equipment can help rescue passengers, but never sets a regular challenge record.
  return Object.keys(challenges(line)).filter(
    (k) => checks[k] && (!s.trip || k === "board" || k === "rescue"),
  );
}
