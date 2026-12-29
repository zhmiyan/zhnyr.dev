import {
  lampRadius,
  lightFares,
  glowTime,
  lightShield,
} from "../game/fireflies.js";
import { skills } from "../game/skills.js";
import { stationFor } from "../game/station.js";
// Only authoritative seats and timers decide which lights are on. Both renderers read the same pose.
export function lightView(s) {
  const l = s.lamps;
  if (!l || s.phase !== "play") return null;
  const mode = l.lit ? "linked" : l.first === null ? "ready" : "racing";
  const time = (
    Math.ceil(Math.max(0, l.until - s.clock - 1e-9) * 10) / 10
  ).toFixed(1);
  const lights = stationFor(s.line).lanterns.map((p, i) => ({
    ...p,
    on: l.lit || l.first === i,
  }));
  const labels = l.lit
    ? s.clock - l.at < 2.3
      ? [`✓ +${lightFares} fares`, `✓ ${lightShield}s shield`]
      : []
    : lights.map(({ on }, i) => {
        const name = i ? "B" : "A";
        return on
          ? `${name} ✓`
          : mode === "ready"
            ? `${name} · Light`
            : `${name} · ${time}s`;
      });
  return { mode, lights, labels };
}
export function fires(s) {
  if (s.phase !== "play") return [];
  return [s.p, ...(s.peers ?? []).map((v) => v.p)]
    .filter((p) => p.fire && p.hp > 0 && s.clock < p.fire.until)
    .map((p) => p.fire);
}
export const fieldRadius = skills.foxfire.radius;
export function lightHUD(s, view, pin, set, $) {
  const v = lightView(s),
    state = v?.mode ?? "off";
  if ($("marks").dataset.lights !== state) $("marks").dataset.lights = state;
  for (const [i, id] of ["lamp-a", "lamp-b"].entries()) {
    const el = $(id),
      label = v?.labels[i];
    el.hidden = !label;
    if (!label) continue;
    const p = v.lights[i],
      arrow = pin(id, view.project(p.x, p.z, 1.8), 49);
    el.classList.toggle("kindled", p.on);
    set(id, arrow + label);
  }
}
export function lightSlip(s, mode, $) {
  const l = s?.lamps,
    slip = $("light-slip");
  slip.hidden = !l || !["paused", "won", "lost"].includes(mode);
  if (slip.hidden) return;
  slip.textContent = l.lit
    ? `Lanterns linked · +${l.points} pts · +${lightFares} fares${mode === "lost" ? " · Board for the stamp." : ""}`
    : mode === "paused" && s.phase !== "boarding"
      ? `Optional: stand on A or B, then reach the other within ${glowTime}s of leaving. A friend can hold the light.`
      : "Lanterns unlinked · Try both before the last bell.";
}

export function illustrateLights(s, still, oval, text) {
  const t = still ? 0 : s.clock;
  for (const p of fires(s)) {
    oval(p.x, p.z, fieldRadius, "#d7f578", true);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + 0.32 * t;
      oval(
        p.x + Math.cos(a) * fieldRadius,
        p.z + Math.sin(a) * fieldRadius,
        0.082,
        "#defc89",
      );
    }
    text(p.x, p.z, "✦", "#f6ff98", 0.61, 0.17);
  }
  const v = lightView(s);
  if (!v) return;
  if (v.mode !== "ready") {
    const a = v.lights[s.lamps.first],
      b = v.lights[1 - s.lamps.first];
    for (let i = 0; i < 13; i++) {
      const f = (i + 0.5 + ((t * 0.94) % 1)) / 13;
      oval(
        a.x + (b.x - a.x) * f,
        a.z + (b.z - a.z) * f + 0.15 * Math.sin(i + t * 2),
        0.067,
        i % 2 ? "#fff695" : "#fff8cc",
      );
    }
  }
  for (const { x, z, on } of v.lights) {
    if (!s.lamps.lit) oval(x, z, lampRadius, on ? "#ffde72" : "#e1b2ff", true);
    oval(x, z, 0.34, "#211c3c");
    oval(x, z - 0.42, 0.11, "#a06852");
    oval(x, z - 0.8, 0.46, "#3c2940");
    oval(x, z - 0.81, 0.37, on ? "#fff683" : "#e2a5ff");
    oval(x, z - 1.19, 0.42, "#46253e");
    oval(x, z - 1.36, 0.094, "#ffc269");
    text(x, z - 0.53, "✦", "#5f375c", 0.42);
  }
}
