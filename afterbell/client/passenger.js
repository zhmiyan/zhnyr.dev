import { stationFor, limit, edge } from "../game/station.js";
// Only the waiting position has collision. Don't simulate a second steering system in the browser.
export function passengerPose(s) {
  const r = s.rescue,
    pet = stationFor(s.line).stray;
  if (!r || !pet) return null;
  if (s.phase === "boarding" || s.phase === "won")
    return r.safe ? { mode: "riding", pet } : null;
  const escort =
    r.lead === (s.you ?? 0) ? s.p : s.peers?.find((a) => a.slot === r.lead)?.p;
  if (!escort && !r.safe) return { mode: "waiting", pet, x: pet.x, z: pet.z };
  const p = escort ?? s.p;
  return {
    mode: "following",
    pet,
    x: p.x + (p.x > edge.x - 0.92 ? -0.9 : 0.9),
    z: limit(p.z + 0.22, -edge.z, edge.z),
  };
}

const hex = (n) => "#" + n.toString(16).padStart(6, "0");
// A scarf, ticket bell, paws on the sill and three tabby stripes. Shared with the Cat Car windows.
export function drawPassenger(g, pet, x, y, size, awake = true) {
  const fur = hex(pet.coat),
    scarf = hex(pet.bib),
    ink = "#302737",
    cream = "#fff6da";
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  function oval(x, y, w, h, c) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    g.fill();
  }
  function tri(x, y, dx, dy, c) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + dx, y + dy);
    g.lineTo(x - dx * 0.18, y + dy);
    g.closePath();
    g.fill();
  }
  oval(0, 23, 30, 20, ink);
  oval(0, 23, 27, 17, scarf);
  for (const side of [-1, 1]) {
    tri(side * 34, -46, -side * 31, 35, ink);
    tri(side * 32, -39, -side * 25, 30, fur);
    tri(side * 29, -32, -side * 15, 21, "#f29080");
  }
  oval(0, -4, 41, 32, ink);
  oval(0, -4, 38, 29, fur);
  oval(0, 6, 22, 14, cream);
  for (const i of [-1, 0, 1]) oval(i * 10, -26, 3, i ? 6 : 8, scarf);
  for (const side of [-1, 1]) {
    oval(16 * side, -3, 4, awake ? 6 : 1.8, ink);
    if (awake) oval(16 * side - 1, -5, 1.6, 1.6, cream);
    oval(27 * side, 5, 5.2, 2.6, "#ef897a");
    oval(side * 23, 34, 12, 9, ink);
    oval(side * 23, 33, 9, 6.6, cream);
    g.strokeStyle = ink;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(0, 7);
    g.quadraticCurveTo(5 * side, 16, 10 * side, 9);
    g.stroke();
  }
  oval(0, 5, 4, 3, ink);
  oval(0, 33, 6, 6, "#ffc654");
  oval(0, 35, 2, 2, ink);
  g.restore();
}
const images = new Map();
export function portrait(pet) {
  if (!images.has(pet)) {
    const c = document.createElement("canvas");
    c.width = c.height = 144;
    drawPassenger(c.getContext("2d"), pet, 72, 72, 144);
    images.set(pet, c.toDataURL());
  }
  return images.get(pet);
}
