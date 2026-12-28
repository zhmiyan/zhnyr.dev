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
function draw(s, guide, showNets, showGarden, bearing) {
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
  if (showGarden) reefMap(guide, point, circle, label, ink, gold);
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
export function chart(guide, route, rescue, garden, meet) {
  const tools = mapTools(guide, garden, meet);
  const layer = rescueLayer(guide.nets, rescue);
  let showGarden = false,
    showNets = false,
    latest = null;
  function switchSheet(n, g = false) {
    showGarden = g;
    showNets = n;
    $("garden-sheet").hidden = !g;
    $("bloom-tab").setAttribute("aria-pressed", String(g));
    $("net-sheet").hidden = !n;
    $("call-sheet").hidden = n || g;
    $("net-tab").setAttribute("aria-pressed", String(n));
    $("song-tab").setAttribute("aria-pressed", String(!n && !g));
    $("map-key").textContent = g
      ? "✦ Sun Cup · 1–3 Gardens · ◆ Bearing"
      : n
        ? "▲ You · A–C Rescue sites · ◆ Bearing"
        : "▲ You   ○ Air   ◆ Bearing";
    if (latest) redraw(latest);
  }
  $("bloom-tab").onclick = () => switchSheet(false, true);
  $("net-tab").onclick = () => switchSheet(true);
  $("song-tab").onclick = () => switchSheet(false);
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
    if (showGarden) {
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
    if (showNets) {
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
    latest = s;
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
    refreshCoats();
    if (showNets) layer.update(blocked);
    // Crew air, chapter copy and controls stay live. Only redraw the full
    // depth chart when its visible markers or the actual bearing change.
    const bearing = guide.target(s).at;
    const paint = JSON.stringify([
      showNets,
      showGarden,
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
      draw(s, guide, showNets, showGarden, bearing);
      lastPaint = paint;
    }
  }
  return {
    redraw,
    open() {
      latest = null;
      lastPaint = "";
      if (
        guide.bloom.pin ||
        (!guide.song.pin &&
          !guide.nets.pin &&
          !guide.ferry.active &&
          (guide.bloom.cargo || guide.bloom.complete))
      )
        return switchSheet(false, true);
      switchSheet(
        !!guide.nets.pin ||
          (!guide.song.pin && !!guide.nets.freed.size && !guide.ferry.active),
      );
    },
  };
}
