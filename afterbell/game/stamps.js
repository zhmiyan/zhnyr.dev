import { stationFor } from "./station.js";
import { species } from "./bestiary.js";

export function challenges(line) {
  return {
    board: "Board the tram",
    express: `Finish in ${line.par}s or less`,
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
    express: s.clock <= line.par,
    guardian: s.guardianDefeated,
    clean: s.hits === 0,
  };
  return Object.keys(challenges(line)).filter((k) => checks[k]);
}
