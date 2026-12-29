import { warning, attackFor } from "../game/bestiary.js";
import { limit, dist } from "../game/station.js";

function lane(e, p, a) {
  const moving = e.mode === "lunge",
    speed = a.distance / a.duration,
    length = moving ? speed * e.t : a.distance;
  const dx = p.x - e.x,
    dz = p.z - e.z;
  const along = dx * e.aimX + dz * e.aimZ,
    near = limit(along, 0, length);
  if (Math.hypot(dx - near * e.aimX, dz - near * e.aimZ) >= a.radius)
    return null;
  const across = dx * e.aimZ - dz * e.aimX;
  const contact = along - Math.sqrt(Math.max(0, a.radius ** 2 - across ** 2));
  return {
    seconds: (moving ? 0 : e.t) + Math.max(0, contact) / speed,
    action: "Sidestep",
    label: "Rush",
  };
}
function cue(e, p) {
  const a = attackFor(e);
  if (a.shape === "lane") return lane(e, p, a);
  const w = warning(e);
  if (!w) return null;
  const d = dist(p, w);
  if (d < (w.inner ?? 0) || d >= w.radius) return null;
  if (w.inner)
    return {
      seconds: e.t,
      action: d - w.inner < w.radius - d ? "Step inside" : "Step out",
      label: "Halo",
    };
  if (w.tracking)
    return {
      seconds: e.t,
      action: "Keep moving",
      label: "Tracking",
      tracking: true,
    };
  return {
    seconds: e.t,
    action: "Step out",
    label: a.lock ? "Locked" : a.at === "self" ? "Burst" : "Flare",
  };
}
// Advisory only: read the rendered warnings at this keeper's feet. Never mutate a shared frame.
export function threat(s) {
  if (!s.p.hp || s.phase !== "play") return null;
  let next = null;
  for (const e of s.enemies) {
    if (e.mode !== "warn" && e.mode !== "lunge") continue;
    const signal = cue(e, s.p);
    if (signal && (!next || signal.seconds < next.seconds))
      next = { ...signal, kind: e.kind };
  }
  return next;
}

export function charge(t, total) {
  return {
    text: t > 0 ? (Math.ceil(t * 10) / 10).toFixed(1) + "s" : "Ready",
    fill: limit(1 - t / total, 0, 1),
  };
}

// A single status node moves into the task panel on touch, clear of both thumbs.
export function mountSignals($, set) {
  const signal = $("signal"),
    dash = $("dash-fill"),
    thumb = $("thumb-fill"),
    skillFill = $("skill-fill");
  function fill(el, value) {
    const width = `scaleX(${value.toFixed(3)})`;
    if (el.style.transform !== width) el.style.transform = width;
  }
  return {
    touch() {
      if (signal.parentElement.id === "switchboard")
        $("goal").parentElement.append(signal);
    },
    draw(s, skill) {
      const p = s.p,
        dodge = charge(p.cool, p.stats.cool),
        cast = charge(p.skillCool, skill.cooldown * p.stats.skillRate);
      fill(dash, dodge.fill);
      fill(thumb, dodge.fill);
      fill(
        skillFill,
        p.anchor
          ? limit((p.anchor.until - s.clock) / skill.duration, 0, 1)
          : cast.fill,
      );
      set("dash-time", p.hp ? dodge.text : "Down");
      set("dash-thumb", p.hp ? dodge.text : "Down");
      const alert = threat(s);
      signal.hidden = !alert;
      $("hud").classList.toggle("at-risk", !!alert);
      if (!alert) return;
      signal.classList.toggle("following", !!alert.tracking);
      set("risk", `${alert.label} · ${alert.action}`);
      set(
        "impact",
        alert.seconds <= 0.08
          ? "NOW"
          : (Math.ceil(alert.seconds * 10) / 10).toFixed(1) + "s",
      );
    },
  };
}
