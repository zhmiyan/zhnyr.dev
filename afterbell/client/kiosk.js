import { upgrades } from "../game/loadout.js";
import { canBuy } from "../game/fares.js";

// Shelf selection is local. Only an actual pick or purchase goes to the depot.
export function mountShelves(holder, offers) {
  const labels = {
    charms: "Charms",
    tools: "Tools",
    kit: "Field kit",
    relics: "Relics",
    masks: "Masks",
  };
  const groups = new Map();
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
    for (const button of offers.children)
      button.hidden = !groups.get(active).includes(button.id);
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
      select(first ?? groups.keys().next().value);
  };
}
