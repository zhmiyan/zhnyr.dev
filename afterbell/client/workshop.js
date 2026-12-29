import { pairs, activePairs } from "../game/workshop.js";
import { upgrades } from "../game/loadout.js";
// A seal is a souvenir, not an unlock. Failed shifts never populate either page.
export function workshopBook(storage) {
  const memory = new Map();
  const key = (crew) => `afterbell:${crew ? "crew:" : ""}workshop`;
  function read(crew = false) {
    const k = key(crew),
      values = new Set(memory.get(k));
    try {
      const raw = JSON.parse((storage ?? localStorage).getItem(k));
      if (Array.isArray(raw)) for (const v of raw) values.add(v);
    } catch {}
    return Object.keys(pairs).filter((id) => values.has(id));
  }
  function save(s) {
    if (s.phase !== "won") return;
    const live = activePairs(s.gear);
    if (!live.length) return;
    const old = read(!!s.you),
      k = key(s.you),
      next = [...new Set([...old, ...live])];
    if (next.length === old.length) return;
    memory.set(k, next);
    try {
      (storage ?? localStorage).setItem(k, JSON.stringify(next));
    } catch {}
  }
  return { read, save };
}
export function poses(s) {
  if (s.phase !== "play") return [];
  const out = [];
  for (const actor of [s, ...(s.peers ?? [])]) {
    const d = actor.p.device;
    if (!d || actor.p.hp <= 0 || d.until <= s.clock) continue;
    out.push({
      ...d,
      beam: d.trace && s.clock - d.trace.at < 0.22 ? d.trace : null,
    });
  }
  return out;
}
// A button is a whole blueprint, including the parts, so a narrow phone has one generous tap target.
export function blueprints($, pins, refresh) {
  const buttons = new Map(),
    list = $("blueprints");
  const row = (b, tag, v) => {
    const el = document.createElement(tag);
    el.textContent = v;
    b.append(el);
    return el;
  };
  for (const [id, pair] of Object.entries(pairs)) {
    const b = row(list, "button", "");
    b.dataset.pair = id;
    row(b, "b", pair.name);
    row(b, "span", pair.items.map((i) => upgrades[i].title).join(" + "));
    row(b, "small", pair.detail);
    const stamps = row(b, "em", ""),
      action = row(b, "i", "Pin both");
    b.onclick = () => refresh(!pins.pair(id));
    buttons.set(id, { b, stamps, action });
  }
  function view(open) {
    list.hidden = !open;
    $("pin-list").hidden = open;
    $("pair-tab").setAttribute("aria-pressed", String(open));
    $("gear-tab").setAttribute("aria-pressed", String(!open));
    $("plan-tip").textContent = open
      ? "Pin both parts. Equip them in either order for the bonus, then board to stamp the blueprint."
      : "Pin up to four favorites. ★ Picks opens first when you can take one. You still choose or buy gear on the platform.";
  }
  $("pair-tab").onclick = () => view(true);
  $("gear-tab").onclick = () => view(false);
  return {
    pins(ids) {
      for (const [id, { b, action }] of buttons) {
        const count = pairs[id].items.filter((p) => ids.includes(p)).length;
        b.setAttribute("aria-pressed", String(count === 2));
        action.textContent = ["Pin both", "Pin last", "Unpin pair"][count];
      }
    },
    seals(book) {
      const solo = book.workshop(),
        crew = book.workshop(true);
      $("pair-tab").textContent =
        `Blueprints · ${new Set([...solo, ...crew]).size}/${buttons.size}`;
      for (const [id, { stamps }] of buttons)
        stamps.textContent = `${solo.includes(id) ? "✓" : "○"} Solo   ${crew.includes(id) ? "✓" : "○"} Crew`;
    },
  };
}

export function paperMachines(s, g, project, k, still) {
  const tau = 2 * Math.PI;
  for (const d of poses(s)) {
    const t = still ? 0 : s.clock,
      at = project(d.x, d.z),
      ghost = d.kind === "double",
      col = ghost ? "#dba1ff" : "#ffc257";
    g.save();
    if (d.beam) {
      const end = project(d.beam.x, d.beam.z, 0.75);
      g.beginPath();
      g.moveTo(at.x, at.y - 0.56 * k);
      g.lineTo(end.x, end.y);
      g.strokeStyle = "#fff4ac";
      g.lineWidth = Math.max(2, 0.074 * k);
      g.stroke();
    }
    g.translate(at.x, at.y);
    g.scale(k, k);
    const box = (c, x, y, w, h) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    const orb = (c, x, y, r) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, tau);
      g.fill();
    };
    g.strokeStyle = col;
    g.lineWidth = 0.054;
    g.beginPath();
    g.ellipse(0, 0, 0.69, 0.46, 0, 0, tau);
    g.stroke();
    const ink = "#332338";
    if (ghost) {
      g.translate(0, -0.05 - 0.064 * Math.sin(3 * t));
      orb("#894bc1", 0, -0.35, 0.35);
      orb(col, 0, -0.8, 0.44);
      orb("#affaf9", 0, -0.36, 0.09);
    } else {
      box(ink, -0.41, -0.27, 0.82, 0.29);
      box(col, -0.32, -0.42, 0.64, 0.14);
      box("#be582a", -0.43, -0.92, 0.86, 0.52);
      box(ink, -0.34, -0.79, 0.68, 0.26);
      box(col, -0.43, -1, 0.86, 0.12);
    }
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(0.13 * side, -1);
      g.lineTo(0.37 * side, -1.35);
      g.lineTo(0.43 * side, -0.9);
      g.fillStyle = ghost ? col : ink;
      g.fill();
      orb(ghost ? ink : "#9bf8ff", 0.16 * side, ghost ? -0.83 : -0.65, 0.071);
    }
    g.restore();
  }
}
