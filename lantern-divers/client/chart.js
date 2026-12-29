import { foxSheet, foxMap } from "./fox-ui.js";
import { twinSheet, twinMap } from "./twin-ui.js";
import { tasks } from "./shared/pilot.js";
import { mapTools, reefMap } from "./bloom-ui.js";
import { rescueLayer } from "./net-ui.js";
import { district as d } from "./shared/world.js";
import { instruments, well, coats } from "./content/soundings.js";
const $ = (id) => document.getElementById(id);
const places = [...instruments, well];
const ink = "#0a3142",
  gold = "#ffd892",
  mint = "#9affdd";
// One world-space projection for obstacles, the course line, divers and selectable pins.
const point = ([x, , z]) => [160 + x * 9, 34 + (z - d.bounds[0][2]) * 8.4];
function draw(
  s,
  guide,
  showNets,
  showGarden,
  bearing,
  courseLabel,
  showTwin,
  showFox,
) {
  const c = $("bathymetry").getContext("2d");
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.fillStyle = ink;
  c.fillRect(0, 0, 320, 372);
  function circle(x, y, r, fill, border) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (border) {
      c.strokeStyle = border;
      c.stroke();
    }
  }
  function label(str, x, y, color = "#c8e7dc") {
    c.fillStyle = color;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 13px monospace";
    c.fillText(str, x, y);
  }
  // Sounding contours, compass ticks and a shoal around the outer rim.
  for (let j = 0; j < 6; j++) {
    c.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i * Math.PI) / 45,
        k = 1 + 0.075 * Math.sin(3 * a) + 0.045 * Math.sin(8 * a + j * 0.14);
      c.lineTo(
        156 + (185 - j * 23) * k * Math.cos(a),
        154 + (221 - j * 26) * k * Math.sin(a),
      );
    }
    c.closePath();
    c.fillStyle = j < 2 ? "#1d5c66" : "#09293b39";
    c.fill();
    c.strokeStyle = "#70bab24d";
    c.stroke();
  }
  c.strokeStyle = "#bde8dc20";
  c.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    c.beginPath();
    c.moveTo(25 + 45 * i, 0);
    c.lineTo(25 + 45 * i, 372);
    c.moveTo(0, 34 + 42 * i);
    c.lineTo(320, 34 + 42 * i);
    c.stroke();
  }
  c.strokeStyle = "#8ccab674";
  c.strokeRect(6, 6, 308, 360);
  label("↑ N", 281, 25, gold);
  label("T I D E G L A S S", 95, 25);
  c.fillStyle = "#436e78";
  for (const a of d.solids) {
    const [x, y] = point(a.at);
    c.fillRect(
      x - 4.5 * a.size[0],
      y - 4.2 * a.size[2],
      9 * a.size[0],
      8.4 * a.size[2],
    );
  }
  label("Wreck", 160, 160);
  label("Arch", 238, 114);
  const dock = point(d.dock);
  circle(...dock, 16, null, gold);
  label("Dock", dock[0], dock[1] + 25, gold);
  c.lineWidth = 1.6;
  for (const a of d.pockets) circle(...point(a.at), 7, null, mint);
  const me = s.crew.find((x) => x.slot === s.you),
    here = point(me.pos),
    to = point(bearing);
  c.beginPath();
  c.setLineDash([4, 5]);
  c.moveTo(...here);
  c.lineTo(...to);
  c.strokeStyle = gold;
  c.stroke();
  c.setLineDash([]);
  c.save();
  c.translate(...to);
  c.rotate(Math.PI / 4);
  c.fillStyle = gold;
  c.fillRect(-5, -5, 10, 10);
  c.restore();
  if (showFox) foxMap(guide.fox, c, point, circle, label);
  else if (showTwin) twinMap(guide.twins, c, point, circle, label);
  else if (courseLabel) {
    if (
      s.quest &&
      s.carrier === null &&
      d.requests.some((q) => q.id === s.quest && q.at === bearing)
    ) {
      c.save();
      c.setLineDash([2, 3]);
      circle(...to, 18, null, gold);
      c.restore();
    }
    // Name the actual next turn, not a different voyage or a point behind a roof.
    const [u, v] = to;
    const tag = courseLabel.slice(0, 23),
      w = tag.length * 7.9 + 14;
    const x = Math.max(w / 2 + 8, Math.min(312 - w / 2, u)),
      y = v < 82 ? v + 26 : v - 25;
    circle(u, v, 12, null, gold);
    c.fillStyle = gold;
    c.fillRect(x - w / 2, y - 11, w, 22);
    label(tag, x, y, ink);
  } else if (showGarden) reefMap(guide, point, circle, label, ink, gold);
  else if (showNets) {
    for (const [i, a] of guide.nets.sites.entries()) {
      const [x, y] = point(a.at),
        ok = guide.nets.freed.has(a.id);
      if (a === guide.nets.pin) circle(x, y, 17, null, gold);
      circle(x, y, 12, ok ? a.color : ink, a.color);
      label(String.fromCharCode(65 + i), x, y, ok ? ink : a.color);
    }
  } else
    for (const [i, a] of places.entries()) {
      const [x, y] = point(a.at),
        lit =
          guide.song.records.has(a.id) ||
          (a === well && guide.song.next() === well);
      if (a === guide.song.pin) circle(x, y, 17, null, gold);
      circle(x, y, 12, lit ? a.color : ink, a.color);
      label(i === 3 ? "✦" : i + 1, x, y, lit ? ink : a.color);
    }
  if (guide.ferry.active) {
    for (const [i, stop] of guide.ferry.stops.entries()) {
      const pos = point(stop.at);
      const on = i < guide.ferry.step;
      if (guide.ferry.current === stop) circle(...pos, 14, null, gold);
      circle(...pos, 10, on ? stop.color : ink, stop.color);
      label(on ? "✓" : "✦", ...pos, on ? ink : stop.color);
    }
  }
  for (const p of s.crew)
    if (p !== me) {
      const at = point(p.pos);
      if (guide.buddy === p.slot || guide.bloom.courier === p.slot)
        circle(...at, 12, null, gold);
      circle(...at, 8, p.air < 25 ? "#ff8d78" : "#ab9aff", ink);
      label(p.slot + 1, ...at, ink);
    }
  c.save();
  c.translate(...here);
  c.rotate(-me.yaw);
  c.beginPath();
  c.moveTo(0, -11);
  c.lineTo(7, 8);
  c.lineTo(0, 5);
  c.lineTo(-7, 8);
  c.closePath();
  c.fillStyle = "#fff";
  c.fill();
  c.strokeStyle = ink;
  c.stroke();
  c.restore();
}
export function chart(guide, route, rescue, garden, meet, current, align) {
  const steps = tasks.map((task) => {
    const row = document.createElement("li");
    row.textContent = task;
    $("chapter-steps").append(row);
    return row;
  });
  function updateCourse(s, tar) {
    const leg = current();
    $("story-route").hidden = !!(
      guide.ferry.active ||
      guide.run ||
      (!s.next && !s.quest) ||
      !(
        guide.buddy != null ||
        guide.fox.pinned ||
        guide.twins.pinned ||
        guide.lead ||
        guide.nets.pin ||
        guide.song.pin ||
        guide.bloom.pin ||
        guide.photo
      )
    );
    const put = (id, copy) => {
      if ($(id).textContent !== copy) $(id).textContent = copy;
    };
    put(
      "course-face",
      leg && !leg.hold ? "Back to dive" : "Face marker & return",
    );
    put(
      "course-id",
      `${s.mode === "crew" ? `You are D${s.you + 1}` : "Solo"} · ${leg?.step ? `Step ${leg.step} of ${tasks.length}` : "Live course"}`,
    );
    put("course-title", leg?.title || $("mission").textContent);
    put("course-detail", leg?.detail || $("objective").textContent);
    put(
      "course-hint",
      leg?.hold
        ? `${leg.hint}. Hold the compass or G to follow the lights.`
        : leg?.hint || $("steer-tip").textContent || tar.label,
    );
    put(
      "course-team",
      tar.fox
        ? "Light the next shrine together. Switch leaders with a pulse when Nori arrives."
        : tar.twin
          ? "One light each earns a duet. A solo diver can light both. Open Twin Lights for the flight record."
          : s.mode === "crew"
            ? "Select a numbered diver or Meet to regroup. Only the carrier hands in. Everyone eligible earns pearls once."
            : "Mint rings refill your air. Tap your air gauge to take a detour.",
    );
    $("chapter-steps").hidden = !leg?.step;
    if (leg?.step)
      steps.forEach((node, i) => {
        const tag =
          i + 1 === leg.step ? "step" : i + 1 < leg.step ? "done" : "later";
        if (node.dataset.progress !== tag) {
          node.dataset.progress = tag;
          if (tag === "step") node.setAttribute("aria-current", "step");
          else node.removeAttribute("aria-current");
        }
      });
  }
  $("course-face").onclick = align;
  const tools = mapTools(guide, garden, meet);
  const layer = rescueLayer(guide.nets, rescue);
  const updateTwins = twinSheet(guide.twins);
  const updateFox = foxSheet(guide.fox);
  const layers = {
    course: ["course-sheet", "▲ You · ○ Air · ◆ Next marker"],
    song: ["call-sheet", "▲ You · ○ Air · ◆ Bearing"],
    net: ["net-sheet", "▲ You · A–C Rescue sites · ◆ Bearing"],
    bloom: ["garden-sheet", "✦ Sun Cup · 1–3 Gardens · ◆ Bearing"],
    fox: ["fox-sheet", "N Nori · 1–3 Shrines · ○ Air"],
    twin: ["twin-sheet", "S Sun · M Moon · ◇ Arch · ○ Air"],
  };
  let selected = "course",
    latest = null;
  function switchSheet(id) {
    selected = id;
    for (const [key, [sheet]] of Object.entries(layers)) {
      $(sheet).hidden = id !== key;
      $(`${key}-tab`).setAttribute("aria-pressed", String(id === key));
    }
    $("map-key").textContent = layers[id][1];
    if (latest) redraw(latest);
  }
  for (const key of Object.keys(layers))
    $(`${key}-tab`).onclick = () => switchSheet(key);
  const song = guide.song,
    canvas = $("bathymetry");
  const pins = places.map((site, i) => {
    const b = document.createElement("button"),
      num = document.createElement("b"),
      name = document.createElement("span"),
      tag = document.createElement("small");
    b.dataset.site = site.id;
    num.textContent = site === well ? "✦" : String(i + 1);
    num.style.backgroundColor = site.color;
    name.textContent =
      site.name +
      (site === well ? " · Surface" : " · " + Math.abs(site.at[1]) + " m");
    b.append(num, name, tag);
    b.onclick = () => route(site.id);
    $("site-list").append(b);
    return { site, b, tag };
  });
  canvas.onclick = (e) => {
    const r = canvas.getBoundingClientRect(),
      x = ((e.clientX - r.left) * 320) / r.width,
      y = ((e.clientY - r.top) * 372) / r.height;
    if (!latest) return;
    // Crew icons are drawn last. Give the visible top icon priority, with
    // explicit Meet rows for divers sharing the same pixel.
    const friend = latest.crew
      .filter((m) => m.slot !== latest.you)
      .map((m) => {
        const [u, v] = point(m.pos);
        return { slot: m.slot, gap: Math.hypot(x - u, y - v) };
      })
      .reverse()
      .sort((a, b) => a.gap - b.gap)[0];
    if (friend?.gap < 13) {
      meet(friend.slot);
      return;
    }
    if (["course", "twin", "fox"].includes(selected)) return;
    if (selected === "bloom") {
      const hit = tools.choices.find(({ bed }) => {
        const [u, v] = point(bed.at);
        return Math.hypot(x - u, y - v) < 20;
      });
      if (hit && !hit.button.disabled) garden(hit.bed.id);
      else if (!hit) {
        const [u, v] = point(guide.bloom.beds[0].source.at);
        if (Math.hypot(x - u, y - v) < 20 && !tools.choices[0].button.disabled)
          garden(guide.bloom.beds[0].id);
      }
      return;
    }
    if (selected === "net") {
      const hit = layer.pins.find(({ a }) => {
        const [u, v] = point(a.at);
        return Math.hypot(x - u, y - v) < 24;
      });
      if (hit && !hit.b.disabled) rescue(hit.a.id);
      return;
    }
    const hit = pins.find(({ site }) => {
      const [a, b] = point(site.at);
      return Math.hypot(x - a, y - b) < 24;
    });
    if (hit && !hit.b.disabled) route(hit.site.id);
  };
  $("clear-route").onclick = () => route(null);
  const swatches = [{ name: "Off" }, ...coats].map(({ name }, i) => {
    const b = document.createElement("button");
    b.textContent = name;
    b.dataset.coat = i - 1;
    b.onclick = () => {
      song.dress(i - 1);
      refreshCoats();
    };
    $("coats").append(b);
    return b;
  });
  function refreshCoats() {
    $("closet").hidden = !song.wins;
    swatches.forEach((b, i) => {
      b.hidden = i > song.wins;
      b.setAttribute("aria-pressed", String(i - 1 === song.coat));
    });
    $("next-coat").textContent =
      song.wins < coats.length
        ? `Play an encore for ${coats[song.wins].name}.`
        : "All three colors unlocked.";
  }
  let lastPaint = "";
  function redraw(s) {
    const showNets = selected === "net",
      showGarden = selected === "bloom",
      showCourse = selected === "course",
      showFox = selected === "fox",
      showTwin = selected === "twin";
    const tookRequest = s.quest && latest && latest.quest !== s.quest;
    latest = s;
    if (tookRequest && !showCourse) {
      switchSheet("course");
      return;
    }
    const num = song.records.size,
      blocked = !!(s.quest || guide.run || guide.ferry.active);
    $("song-count").textContent = `${num}/${instruments.length} CALLS RECORDED`;
    $("song-info").textContent = guide.ferry.active
      ? "The stars are ferry lamps. Pulse within 6 m, then swim into the light. Pause the ferry in Logbook to change routes."
      : blocked
        ? "Finish the request or stop Starwake to plot a course."
        : num === instruments.length
          ? `Surface at the Moonwell. Answer her calls with 1, 2, 3 or tap the keys. Verse ${song.verse + 1} of 3.`
          : "Pip is lost. Pulse within 3 m of each instrument to learn his mother’s song. Split up or swim together. Pick a course below.";
    for (const { site, b, tag } of pins) {
      const locked = site === well && num < instruments.length,
        pinned = song.pin === site;
      b.disabled = locked || blocked;
      b.setAttribute("aria-pressed", String(pinned));
      tag.textContent = locked
        ? "Locked"
        : pinned
          ? "Pinned"
          : song.records.has(site.id)
            ? "Recorded"
            : site === well && song.wins
              ? "Encore"
              : "Go";
    }
    $("clear-route").hidden = !song.pin;
    tools.party(s);
    if (showGarden) tools.update(s, blocked);
    if (showFox) updateFox(s, blocked);
    if (showTwin) updateTwins(s, blocked);
    refreshCoats();
    if (showNets) layer.update(blocked);
    // Crew air, chapter copy and controls stay live. Only redraw the full
    // depth chart when its visible markers or the actual bearing change.
    const tar = guide.target(s),
      bearing = tar.at;
    const caption = showCourse
      ? tar.at === d.dock
        ? "Golden mooring"
        : tar.label
      : null;
    if (showCourse) updateCourse(s, tar);
    const paint = JSON.stringify([
      showNets,
      showGarden,
      showFox ? [guide.fox.step, guide.fox.leader] : null,
      showTwin ? [guide.twins.step, guide.twins.lit] : null,
      caption,
      bearing,
      guide.buddy,
      guide.bloom.courier,
      s.you,
      s.crew.map((p) => [
        p.slot,
        p.pos,
        p.slot === s.you ? p.yaw : 0,
        p.air < 25,
      ]),
      guide.ferry.active,
      guide.ferry.step,
      guide.nets.pin?.id,
      [...guide.nets.freed],
      guide.song.pin?.id,
      [...song.records],
      guide.bloom.pin?.id,
      guide.bloom.cargo?.id,
      [...guide.bloom.opened],
    ]);
    if (paint !== lastPaint) {
      draw(s, guide, showNets, showGarden, bearing, caption, showTwin, showFox);
      lastPaint = paint;
    }
  }
  return {
    redraw,
    open(s) {
      latest = null;
      lastPaint = "";
      if (
        s.quest ||
        guide.ferry.active ||
        guide.run ||
        guide.buddy != null ||
        guide.target(s).air
      )
        return switchSheet("course");
      if (guide.fox.pinned) return switchSheet("fox");
      if (guide.twins.pinned) return switchSheet("twin");
      if (guide.bloom.pin) return switchSheet("bloom");
      if (guide.nets.pin) return switchSheet("net");
      if (guide.song.pin) return switchSheet("song");
      if (guide.bloom.cargo || guide.bloom.complete)
        return switchSheet("bloom");
      if (guide.nets.freed.size) return switchSheet("net");
      return switchSheet(song.wins || song.records.size ? "song" : "course");
    },
  };
}
