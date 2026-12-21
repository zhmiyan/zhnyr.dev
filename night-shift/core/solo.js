import { Room, RULES } from "./room.js";
import { PROPS, byId } from "./shop.js";

const aisleMs = 12000;

// Local seats only. Use the same movement, line of sight and darts as a public shift.
export function soloHunt(start, round = 1, roll) {
  const room = new Room("solo", "Catch Miso", roll);
  room.join("miso", start);
  room.join("hunter", start);
  room.act("miso", { type: "lock" }, start);
  let receipt,
    hops = 0;
  return (now, action) => {
    if (receipt) return receipt;
    // Resolve each scheduled hop before the shot, even after a suspended tab.
    while (
      (hops + 1) * aisleMs < RULES.huntMs &&
      now >= start + (hops + 1) * aisleMs
    ) {
      const from = byId(room.disguise).zone;
      const choices = PROPS.filter((p) => p.zone !== from);
      const id = choices[room.roll(choices.length)].id;
      hops++;
      room.act("miso", { type: "choose", id }, start + hops * aisleMs);
    }
    // Give the hunter a moment to turn before Miso's ears give her away.
    const age = now - start - hops * aisleMs;
    const peeking = (age >= 3000 && age < 4500) || (age >= 8000 && age < 9500);
    if (action) room.act("hunter", action, now, peeking);
    else room.step(now);
    const view = room.view("hunter", now);
    view.round = round;
    view.players = 1;
    view.hint = { n: hops + 1, zone: byId(room.disguise).zone };
    view.hopIn =
      (hops + 1) * aisleMs < RULES.huntMs
        ? Math.ceil((aisleMs - age) / 1000)
        : null;
    view.wobble = peeking && view.phase === "hunt" ? room.disguise : null;
    if (view.phase === "result") {
      view.elapsedMs = Math.min(RULES.huntMs, Math.round(now - start));
      receipt = view;
    }
    return view;
  };
}
