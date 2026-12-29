import { water, loadArt, mark } from "./ocean.js";
import { field, ready } from "./sea.js";
import { W, H, TABLES, FLAVORS, sample, spawn, guide } from "./table.js";
import { fitCanvas, paintTable, overlay } from "./art.js";
const DEG = Math.PI / 180,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function board(el, { onAim, onFlick, onPick, onImpact, onSpot }) {
  const wood = el.querySelector("#wood"),
    glass = el.querySelector("#metal"),
    marks = el.querySelector("#marks");
  let s = null,
    angle = 0,
    power = 0.65,
    drag = null,
    loaded = false,
    metal = null,
    g,
    woodCtx,
    raf = 0,
    received = 0,
    lastLayout = -1,
    spin = [],
    previous = null;
  let showGuide = true,
    seen = 0;
  let selected = "plain",
    rang = false,
    spots = [];
  const art = loadArt(() => {
    lastLayout = -1;
    schedule();
  });
  const bay = new Image();
  bay.onload = () => {
    lastLayout = -1;
    schedule();
  };
  bay.src = new URL("./bay.webp", import.meta.url).href;
  const mine = () => s?.phase === "aim" && s.active === s.you;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const defaultCaps = [
    [3.03, 6.92],
    [4.1, 5.27],
    [3.23, 2.44],
  ];
  function aim(degrees, strength, notify = true) {
    angle = clamp(degrees, -180, 180) * DEG;
    power = clamp(strength, 0.05, 1);
    if (notify) onAim(Math.round(angle / DEG), Math.round(power * 100));
    schedule();
  }
  function schedule() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(draw);
  }
  function draw(now) {
    raf = 0;
    if (!g) return;
    const layout = s?.layout || 0;
    if (layout !== lastLayout) {
      if (TABLES[layout].boss) water(woodCtx, art.sea);
      else paintTable(woodCtx, layout, bay);
      lastLayout = layout;
    }
    const raid = s?.raid,
      seat = raid ? 0 : s?.active;
    const skill = s?.trace?.skill || selected;
    const rolling = s?.phase === "rolling",
      elapsed = rolling ? Math.max(0, s.now - s.started + now - received) : 0;
    const caps = rolling ? sample(s.trace, elapsed) : s?.caps || defaultCaps,
      trail = [];
    if (rolling && !reduced) {
      for (
        let t = Math.max(0, elapsed - 160);
        t < Math.min(elapsed, s.trace.duration);
        t += 25
      )
        trail.push(sample(s.trace, t)[seat]);
    }
    if (previous && previous.length === caps.length && rolling) {
      caps.forEach(([x, y], i) => {
        spin[i] =
          (spin[i] || 0) + 0.85 * (x - previous[i][0] - (y - previous[i][1]));
      });
    }
    previous = caps;
    const pickups = rolling ? s.trace.pickups : [];
    while (seen < pickups.length && pickups[seen].at <= elapsed)
      onPick(pickups[seen++]);
    if (rolling && raid && s.trace.hit && !rang && elapsed >= s.trace.hit.at) {
      rang = true;
      onImpact(s.trace.hit);
    }
    if (metal) metal.draw(caps, spin, raid ? s.active : null);
    overlay(g, {
      ocean: raid
        ? { art, raid, hit: s.trace?.hit, skill, done: s.phase === "result" }
        : null,
      party: s?.mode === "party",
      rollingSeat: s?.active,
      layout,
      owners: s?.owners || [],
      foils: s?.foils || [],
      pickups,
      elapsed,
      reduced,
      target:
        mine() && showGuide
          ? guide(
              caps,
              seat,
              layout,
              angle,
              power,
              raid ? field(TABLES[layout], raid.shots, skill) : undefined,
            )
          : null,
      caps,
      active: s?.phase === "aim" ? seat : -1,
      mine: mine(),
      angle,
      power,
      drag,
      firstAim: mine() && s.used[s.active] === 0,
      drawCaps: !metal,
      spin,
      trail,
    });
    for (const spot of spots) mark(g, spot, FLAVORS[spot.seat].ink);
    if (rolling && elapsed < s.trace.duration) schedule();
  }
  function size() {
    const { width, height } = el.getBoundingClientRect();
    if (!width || !height) return;
    const d = Math.min(devicePixelRatio || 1, 1.6);
    g = fitCanvas(marks, width, height, d);
    woodCtx = fitCanvas(wood, width, height, d);
    metal?.size(width, height);
    lastLayout = -1;
    schedule();
  }
  new ResizeObserver(size).observe(el);
  size();
  async function upgrade() {
    if (loaded) return;
    loaded = true;
    try {
      if (
        !glass.getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      )
        return;
      const { metalCaps } = await import("./metal.js");
      metal = metalCaps(glass, () => {
        metal = null;
        glass.hidden = true;
        el.dataset.renderer = "canvas";
        schedule();
      });
      el.dataset.renderer = "three";
      size();
    } catch {
      metal = null;
      glass.hidden = true;
      el.dataset.renderer = "canvas";
      schedule();
    }
  }
  el.dataset.renderer = "canvas";
  document.addEventListener("visibilitychange", schedule);
  function point(e) {
    const r = el.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * W) / r.width,
      y: ((e.clientY - r.top) * H) / r.height,
    };
  }
  function pull(e) {
    const cur = point(e),
      x = drag.x - cur.x,
      y = drag.y - cur.y,
      n = Math.hypot(x, y);
    if (n < 0.085) return null;
    return { deg: Math.atan2(x, -y) / DEG, power: clamp(n / 1.75, 0.05, 1) };
  }
  el.addEventListener("pointerdown", (e) => {
    if (
      s?.phase === "aim" &&
      s.raid &&
      !mine() &&
      e.button === 0 &&
      e.isPrimary
    )
      onSpot(point(e));
    if (!mine() || drag || e.button !== 0) return;
    el.focus({ preventScroll: true });
    drag = {
      ...point(e),
      pid: e.pointerId,
      turn: s.turn,
      priorAngle: angle / DEG,
      priorPower: power,
    };
    el.setPointerCapture(e.pointerId);
    schedule();
  });
  el.addEventListener("pointermove", (e) => {
    if (drag?.pid !== e.pointerId) return;
    const v = pull(e);
    if (v) aim(v.deg, v.power);
  });
  el.addEventListener("pointerup", (e) => {
    if (drag?.pid !== e.pointerId) return;
    const v = pull(e),
      valid = mine() && drag.turn === s.turn;
    drag = null;
    if (!valid) {
      schedule();
      return;
    }
    if (v) {
      aim(v.deg, v.power);
      fire();
    } else {
      const xy = point(e),
        cap = s.caps[s.raid ? 0 : s.you];
      aim(Math.atan2(xy.x - cap[0], -(xy.y - cap[1])) / DEG, power);
    }
    schedule();
  });
  const cancel = () => {
    if (drag) {
      const d = drag;
      drag = null;
      if (mine() && d.turn === s.turn) aim(d.priorAngle, d.priorPower);
    }
    schedule();
  };
  el.addEventListener("pointercancel", cancel);
  el.addEventListener("lostpointercapture", cancel);
  window.addEventListener("blur", cancel);
  function fire() {
    if (mine())
      onFlick({ x: Math.sin(angle) * power, y: -Math.cos(angle) * power });
  }
  el.addEventListener("keydown", (e) => {
    if (
      s?.phase === "aim" &&
      s.raid &&
      !mine() &&
      e.key.toLowerCase() === "b" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !e.repeat
    ) {
      const { x, y } = field(TABLES[s.layout], s.raid.shots)[0];
      onSpot({ x, y });
    }
    if (!mine() || e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key) {
      case "ArrowLeft":
        aim(angle / DEG - 4, power);
        break;
      case "ArrowRight":
        aim(angle / DEG + 4, power);
        break;
      case "ArrowUp":
        aim(angle / DEG, power + 0.05);
        break;
      case "ArrowDown":
        aim(angle / DEG, power - 0.05);
        break;
      case " ":
      case "Enter":
        if (!e.repeat) fire();
        break;
      default:
        return;
    }
    e.preventDefault();
  });
  return {
    set(next) {
      spots = [];
      const old = s;
      s =
        next?.phase === "waiting"
          ? { ...next, caps: spawn(next.players) }
          : next;
      if (next && TABLES[next.layout].boss && !next.raid)
        s = {
          ...s,
          active: 0,
          caps: spawn(1),
          raid: ready(TABLES[next.layout]),
        };
      selected = "plain";
      rang = false;
      seen = 0;
      el.dataset.ready = mine() ? "yes" : "no";
      received = performance.now();
      if (!next || next.turn !== old?.turn || next.phase !== old?.phase) {
        drag = null;
        if (next?.phase === "aim" && next.you === next.active) {
          if (next.raid) aim(0, 0.86);
          else {
            const [x, y] = next.caps[next.you],
              goal = TABLES[next.layout].goal;
            aim(Math.atan2(goal[0] - x, -(goal[1] - y)) / DEG, 0.65);
          }
        }
        if (!next || next.id !== old?.id || next.phase === "waiting") {
          spin = [];
          previous = null;
        }
      }
      if (next && next.phase !== "preview") upgrade();
      schedule();
    },
    skill(value) {
      selected = value;
      schedule();
    },
    spot(value) {
      spots.push(value);
      schedule();
    },
    guide(yes) {
      showGuide = yes;
      schedule();
    },
    aim,
    fire,
  };
}
