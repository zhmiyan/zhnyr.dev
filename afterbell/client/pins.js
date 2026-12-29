import { pairs } from "../game/workshop.js";
import { blueprints } from "./workshop.js";
import { labels } from "./kiosk.js";
import { upgrades } from "../game/loadout.js";
import { skillFor } from "../game/skills.js";
const slots = 4;
export function favorites(storage) {
  const key = "afterbell:pins";
  let ids = [];
  try {
    const raw = JSON.parse((storage ?? localStorage).getItem(key));
    if (Array.isArray(raw))
      ids = [
        ...new Set(
          raw.filter(
            (id) => typeof id === "string" && Object.hasOwn(upgrades, id),
          ),
        ),
      ].slice(0, slots);
  } catch {}
  function save() {
    try {
      (storage ?? localStorage).setItem(key, JSON.stringify(ids));
    } catch {}
  }
  return {
    read: () => [...ids],
    toggle(id) {
      if (typeof id !== "string" || !Object.hasOwn(upgrades, id)) return false;
      if (ids.includes(id)) ids = ids.filter((item) => item !== id);
      else if (ids.length === slots) return false;
      else ids.push(id);
      save();
      return true;
    },
    pair(id) {
      if (typeof id !== "string" || !Object.hasOwn(pairs, id)) return false;
      const parts = pairs[id].items;
      const missing = parts.filter((k) => !ids.includes(k));
      if (ids.length + missing.length > slots) return false;
      ids = missing.length
        ? [...ids, ...missing]
        : ids.filter((k) => !parts.includes(k));
      save();
      return true;
    },
    clear() {
      ids = [];
      save();
    },
  };
}

// Preview on a throwaway player. Never equip an item or spend a shared fare here.
export function preview(p, id) {
  const item = upgrades[id],
    after = { ...p, stats: { ...p.stats } };
  item.apply(after);
  const from = p.stats,
    to = after.stats,
    skill = skillFor(p.role),
    num = (n) => Number(n.toFixed(2));
  const diff = (name, key, unit = "", scale = 1) =>
    `${name} ${num(from[key] * scale)} → ${num(to[key] * scale)}${unit}`;
  const effects = [];
  if (to.maxHp !== from.maxHp)
    effects.push(diff("Hearts", "maxHp") + ` (+${after.hp - p.hp} HP)`);
  if (to.cool !== from.cool) effects.push(diff("Dash", "cool", "s"));
  if (to.skillRate !== from.skillRate)
    effects.push(diff(skill.name, "skillRate", "s", skill.cooldown));
  if (to.reach !== from.reach) effects.push(diff("Reach", "reach", "m"));
  if (to.guard !== from.guard) effects.push(diff("Guard on hit", "guard", "s"));
  if (to.pickup !== from.pickup) effects.push(diff("Pickup", "pickup", "m"));
  if (to.speed !== from.speed) effects.push(diff("Walk", "speed", "m/s"));
  if (to.recovery !== from.recovery)
    effects.push(diff("Swing", "recovery", "s"));
  return effects.length ? effects.join(" · ") : item.detail;
}

export function mountPlanner($, pins) {
  const buttons = new Map(),
    groups = new Map();
  const plans = blueprints($, pins, refresh);
  function refresh(full = false) {
    const ids = pins.read();
    plans.pins(ids);
    for (const [key, b] of buttons) {
      const i = ids.indexOf(key);
      b.setAttribute("aria-pressed", String(i !== -1));
      b.querySelector("i").textContent = i === -1 ? "☆" : String(i + 1);
    }
    $("pin-count").textContent =
      `★ ${ids.length}/${slots} · ${full ? "Unpin one first" : "Pinned gear"}`;
    if (!ids.length && document.activeElement === $("unpin"))
      $("page-planner").focus({ preventScroll: true });
    $("unpin").disabled = !ids.length;
  }
  for (const [key, item] of Object.entries(upgrades)) {
    const group = item.shelf ?? "tools";
    if (!groups.has(group)) {
      const title = document.createElement("h4"),
        list = document.createElement("div");
      title.textContent = labels[group] ?? group;
      $("pin-list").append(title, list);
      groups.set(group, list);
    }
    const b = document.createElement("button"),
      name = document.createElement("b"),
      icon = document.createElement("i"),
      note = document.createElement("small");
    b.dataset.pin = key;
    icon.setAttribute("aria-hidden", "true");
    name.textContent = item.title;
    note.textContent = `${item.price} fares · ${item.detail}`;
    b.append(icon, name, note);
    b.onclick = () => refresh(!pins.toggle(key));
    buttons.set(key, b);
    groups.get(group).append(b);
  }
  $("unpin").onclick = () => {
    pins.clear();
    refresh();
  };
  refresh();
  return plans;
}
