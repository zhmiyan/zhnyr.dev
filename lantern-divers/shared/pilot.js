// A reading of the current room, never a second quest state machine.
import { district as d, dist, lineOpen, atDock, REACH } from "./world.js";
import { needsWorkshop } from "./navigation.js";
export const tasks = [
  "Take the request",
  "Swim to the marker",
  "Recover the keepsake",
  "Return to the pier",
  "Hand it in",
];
export const keyChoices = ["T", "Y", "U", "I", "O", "K", "L", "N", "X"].map(
  (k) => "Key" + k,
);
export const extraActions = {
  interact: "Use the gold action",
  face: "Face the marker",
  guide: "Hold to follow",
  ping: "Pulse the lantern",
  rise: "Rise",
  sink: "Dive",
};
export function extraKeys(data) {
  const out = {};
  for (const action of Object.keys(extraActions)) {
    const code = data?.[action];
    if (keyChoices.includes(code) && !Object.values(out).includes(code))
      out[action] = code;
  }
  return out;
}
// Convert a heading to ordinary swim inputs. The room still applies its own
// speed limit, collisions, reach, air and prompts. Never send a destination.
export function strokeTo(from, at, yaw) {
  const [x, y, z] = at.map((v, i) => v - from[i]),
    h = Math.hypot(x, z),
    r = Math.hypot(h, y),
    k = Math.min(0.87, r * 0.65) / Math.max(r, 0.001);
  return {
    f: h * k,
    s: 0,
    v: y * k,
    yaw: h > 0.08 ? Math.atan2(-x, -z) : yaw,
    pitch: Math.max(-1.32, Math.min(1.32, Math.atan2(y, h))),
  };
}
export function lesson(s, guide, tar, { touch = false, follow = true } = {}) {
  const me = s.crew.find((m) => m.slot === s.you),
    p = me.pos,
    dock = atDock(d, p),
    gap = dist(p, tar.at),
    dy = tar.at[1] - p[1];
  const find = (id) => d.requests.find((x) => x.id === id),
    q = find(s.quest),
    next = find(s.next),
    work = needsWorkshop(d, s),
    lens = d.lenses[s.profile.lens];
  const go = touch
    ? "Tap here · push stick forward"
    : "R to aim · hold W to swim";
  const level = !follow && Math.abs(dy) > 0.65;
  const vertical = dy < 0 ? (touch ? "Dive" : "C") : touch ? "Up" : "Space";
  const move = level
    ? `${vertical} to ${Math.abs(tar.at[1]).toFixed(1)} m · ${touch ? "then stick forward" : "then R + W"}`
    : tar.via
      ? "Aim again at each turn"
      : go;
  const action = touch ? "Tap" : "E ·";
  const pack = (phase, step, title, hint, detail, why, swim = false) => ({
    phase,
    step,
    title,
    hint,
    detail,
    why: why || detail,
    at: tar.at,
    hold:
      swim && gap > 0.09
        ? `${phase}:${s.quest || s.next}:${s.carrier}:${tar.meet ?? ""}`
        : null,
  });
  if (tar.air)
    return pack(
      "air",
      0,
      "Refill your air",
      tar.via
        ? "Follow the turn to air"
        : tar.label === "Surface"
          ? `Hold ${touch ? "Up" : "Space"} to breathe`
          : "Swim into the bubbles",
      tar.urgent
        ? "Low air. Refill first, then your route returns."
        : "Air detour. Tap the gauge again to cancel.",
      null,
      true,
    );
  if (tar.meet != null)
    return pack(
      "meet",
      0,
      `Meet Diver ${tar.meet + 1}`,
      move,
      "Get within 3 m in clear water to resume your route.",
      null,
      true,
    );
  if (guide.run || guide.ferry.active) return null;
  if (tar.fox) {
    const f = guide.fox,
      act = f.action(s),
      detail = f.describe(s);
    if (f.done)
      return pack(
        "fox-done",
        0,
        "Nori is home",
        touch ? "Tap Keepsake" : "E · Keepsake",
        detail,
      );
    const title =
      f.leader == null ? "Find Nori" : `${f.step + 1}/3 · ${f.current.name}`;
    const hint =
      act === "Wait"
        ? `Wait for D${f.leader + 1}`
        : act
          ? `${touch ? "Tap" : "F ·"} ${act}${act === "Call" ? " Nori" : " shrine"}`
          : move;
    return pack(
      `fox-${tar.fox}`,
      0,
      title,
      hint,
      detail,
      act ? detail : `Reach ${f.current.name}, then pulse.`,
      !act,
    );
  }
  if (tar.twin) {
    const t = guide.twins,
      near = t.near(s),
      detail = t.describe(s);
    if (t.done)
      return pack(
        "twins-done",
        0,
        "Twin Lights · 3/3",
        touch ? "Tap Flight card" : "E · Flight card",
        detail,
      );
    const title = `${t.step + 1}/3 · ${t.current.name}`;
    const hint =
      near != null
        ? touch
          ? "Tap Light"
          : "F · Light this lantern"
        : t.open && !tar.via && t.goal(s).id === "arch"
          ? "Swim through the arch"
          : move;
    return pack(
      `twins-${tar.twin}`,
      0,
      title,
      hint,
      detail,
      near != null
        ? "Pulse to light this lantern."
        : t.open
          ? "Swim into the arch. No pulse needed."
          : `Reach the ${t.goal(s).label}, then pulse.`,
      near == null,
    );
  }
  if (
    !q &&
    (guide.bloom.pin ||
      guide.nets.pin ||
      guide.song.pin ||
      guide.photo ||
      guide.lead)
  )
    return null;
  if (work && lens) {
    const affordable = s.profile.pearls >= lens.cost;
    return pack(
      "fit",
      0,
      `Fit ${lens.name}`,
      dock
        ? affordable
          ? `${action} Open workshop`
          : "Check the crew light"
        : move,
      `${dock ? "You’re at the pier." : "Swim to the pier."} ${affordable ? `Open the workshop and fit the ${lens.name} for ${lens.cost} pearls.` : `Ask a crewmate to fit the ${lens.name} in the workshop.`} This lights the way to the ${(q || next).item.toLowerCase()}.`,
      dock ? null : "Return to the golden mooring to fit a stronger lens.",
      !dock,
    );
  }
  if (!q) {
    if (!next) return null;
    const who = next.from.split(" · ")[0];
    return dock
      ? pack(
          "offer",
          1,
          `Start · ${next.item}`,
          `${action} Take request`,
          `${who} needs the ${next.item.toLowerCase()}. Take the request at the golden ring to reveal its location.`,
        )
      : pack(
          "pier",
          1,
          "Return for a request",
          move,
          `Go back to the golden mooring. Take ${who}’s request there before looking for the ${next.item.toLowerCase()}.`,
          null,
          true,
        );
  }
  if (s.carrier != null && s.carrier !== s.you) {
    const partner = `Diver ${s.carrier + 1}`;
    return pack(
      "escort",
      4,
      `Escort ${partner}`,
      `D${s.carrier + 1} delivers · ${touch ? "Pulse" : "F"} to signal`,
      `${partner} has the ${q.item.toLowerCase()}. Follow them or pulse at the pier to signal home. Only the carrier hands it in.`,
      `Only the carrier can hand it in. ${partner} has the ${q.item.toLowerCase()}.`,
      gap > 2,
    );
  }
  if (s.carrier === s.you) {
    if (dock)
      return pack(
        "bank",
        5,
        `Deliver · ${q.item}`,
        `${action} Hand in keepsake`,
        `Hand it to ${q.from.split(" · ")[0]} to light a harbor lantern. Each eligible diver earns ${q.reward} pearls.`,
      );
    return pack(
      "home",
      4,
      `Return · ${q.item}`,
      level || tar.via
        ? move
        : touch
          ? "Tap here · stick forward for home"
          : "R to face home · hold W",
      `${tar.via ? "Swim out through the passage first. " : ""}Carry the ${q.item.toLowerCase()} to the gold ring at the pier. You must hand it in yourself.`,
      "Not at the pier yet. Swim to the golden mooring, then hand it in.",
      true,
    );
  }
  const clear = lineOpen(d, p, q.at),
    near = dist(p, q.at) <= REACH;
  if (near && clear)
    return pack(
      "take",
      3,
      `Recover · ${q.item}`,
      `${action} Recover ${q.item.toLowerCase()}`,
      `Within reach! Recover the ${q.item.toLowerCase()}, then turn back to the pier.`,
    );
  const tip = tar.via
    ? `Follow ${tar.label.toLowerCase()} through the passage. `
    : "";
  return pack(
    "out",
    2,
    `Find · ${q.item}`,
    move,
    `${tip}${q.clue} Recover it within ${REACH} m.`,
    !clear || tar.via
      ? `Pass through the marked opening. You need a clear path within ${REACH} m.`
      : `${q.item} is ${dist(p, q.at).toFixed(1)} m away. Get within ${REACH} m to recover it.`,
    true,
  );
}
// A shore caption, never a source of unlocks. Discard damaged values and
// keep the tally in memory if local storage is unavailable.
export function tripLog(db) {
  const key = "lantern-divers/pilot-v1",
    lines = [];
  let saved = "",
    sig = "";
  function shore() {
    try {
      const data = JSON.parse(db.getItem(key) || "null");
      if (data && Number.isInteger(data.n) && Number.isInteger(data.l))
        saved = caption(data.n, data.l);
    } catch {}
    return saved;
  }
  function caption(n, l) {
    if (n < 1 || n > d.requests.length || l < 1 || l > d.lenses.length)
      return "";
    const next = d.requests[n];
    return `${n}/${d.requests.length} returned · ${!next ? "Harbor restored" : l < next.lens ? `Fit ${d.lenses[l].name}` : `Next: ${next.item}`}`;
  }
  function record(s, old, event = {}) {
    if (s?.phase !== "dive") return;
    const n = s.profile.completed.length,
      l = s.profile.lens;
    if (
      !old ||
      old.phase !== "dive" ||
      s.id !== old.id ||
      sig !== `${n}:${l}`
    ) {
      sig = `${n}:${l}`;
      saved = caption(n, l);
      try {
        db.setItem(key, JSON.stringify({ n, l }));
      } catch {}
    }
    if (old?.phase !== "dive" || old.id !== s.id) {
      lines.length = 0;
      return;
    }
    const add = (v) => {
      lines.unshift(v);
      lines.length = Math.min(lines.length, 4);
    };
    const q = d.requests.find((q) => q.id === (s.quest || old.quest));
    if (old.quest && !s.quest && q) {
      const gain = s.profile.pearls - old.profile.pearls;
      add(
        `${s.mode === "crew" ? "Crew · " : ""}${q.item} returned · ${gain > 0 ? `+${gain} pearls for you` : "Already in your journal"}`,
      );
    } else if (l !== old.profile.lens)
      add(`${d.lenses[l - 1].name} fitted · ${s.profile.pearls} pearls left`);
    else if (q && s.quest !== old.quest) add(`Accepted · ${q.item}`);
    else if (q && s.carrier !== old.carrier)
      add(
        s.carrier == null
          ? `${q.item} is back at its marker`
          : `${s.carrier === s.you ? "You" : `Diver ${s.carrier + 1}`} recovered the ${q.item.toLowerCase()}`,
      );
    if (event.fox) {
      const a = event.fox;
      add(
        a.kind === "safe"
          ? `Nori waits at ${a.at.name}`
          : a.kind === "call"
            ? `D${a.by + 1} called Nori`
            : `${a.at.name} · D${a.by + 1} ${a.relay ? "took the lead" : "lit the shrine"}${a.gold ? " · Gold" : ""}`,
      );
    }
    if (event.twin) {
      const { kind, by, bridge, side } = event.twin,
        actor = by === s.you ? "You" : `Diver ${by + 1}`;
      add(
        `${bridge.name} · ${kind === "finish" ? "Moon moth awakened" : kind === "cross" ? `${actor} crossed` : kind === "link" ? `${actor} completed the pair` : `${actor} lit ${side ? "Moon" : "Sun"}`}`,
      );
    }
    if (event.flower)
      add(
        `${event.flower.name} in bloom · ${s.mode === "crew" ? "shared with the crew" : "in your garden"}`,
      );
    if (event.recording) add(`Recorded · ${event.recording.name}`);
    if (event.discovery) add(`Charted · ${event.discovery.name}`);
  }
  return { record, shore, lines };
}
