import { upgrades } from "../game/loadout.js";
import { canBuy } from "../game/fares.js";

// Shelf selection is local. Only an actual pick or purchase goes to the depot.
export const labels = {
  charms: "Charms",
  tools: "Tools",
  kit: "Field kit",
  relics: "Relics",
  masks: "Masks",
  gizmos: "Gizmos",
  picks: "★ Picks",
};
export function mountShelves(holder, offers, pins) {
  const groups = new Map([["picks", []]]);
  for (const [key, item] of Object.entries(upgrades)) {
    const shelf = item.shelf ?? "tools";
    if (!groups.has(shelf)) groups.set(shelf, []);
    groups.get(shelf).push(key);
  }
  const buttons = new Map();
  let active;
  function select(shelf) {
    active = shelf;
    for (const [id, button] of buttons)
      button.setAttribute("aria-pressed", String(id === active));
    const ids = groups.get(active);
    // DOM order matters: the first tab stop should be the first visible offer.
    const cards = Array.from(offers.children);
    for (const card of cards) card.hidden = !ids.includes(card.id);
    for (const id of ids) offers.append(cards.find((b) => b.id === id));
  }
  for (const id of groups.keys()) {
    const b = document.createElement("button");
    b.id = "shelf-" + id;
    b.setAttribute("aria-controls", offers.id);
    b.onclick = () => select(id);
    buttons.set(id, b);
    holder.append(b);
  }
  return function update(s, { reset = false, advance = false } = {}) {
    const shopping = s.phase === "shop";
    let first;
    const list = pins.read();
    groups.set("picks", list);
    buttons.get("picks").hidden = !list.length;
    holder.classList.toggle("with-picks", !!list.length);
    for (const [id, keys] of groups) {
      const count = keys.filter((key) =>
        shopping ? canBuy(s, key) : !s.gear.includes(key),
      ).length;
      if (count && !first) first = id;
      const button = buttons.get(id);
      const label = labels[id] ?? id;
      button.textContent = shopping ? `${label} · ${count}` : label;
      button.setAttribute(
        "aria-label",
        shopping ? `${label}: ${count} affordable` : label,
      );
    }
    if (
      reset ||
      !active ||
      (advance && shopping && !groups.get(active).some((k) => canBuy(s, k)))
    )
      select(first ?? "charms");
  };
}
