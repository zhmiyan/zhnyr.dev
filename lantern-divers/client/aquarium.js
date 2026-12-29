import { lights, residents, shorePoint } from "./shared/pocket.js";

// The tank and the downloadable print use the same painter and atlas. A print
// arranges everyone for a portrait rather than cropping a narrow phone screen.
const layouts = [
  [],
  [[50, 43]],
  [
    [34, 36],
    [65, 52],
  ],
  [
    [26, 46],
    [68, 29],
    [54, 57],
  ],
  [
    [22, 34],
    [71, 26],
    [42, 54],
    [78, 56],
  ],
  [
    [18, 42],
    [43, 26],
    [52, 58],
    [71, 31],
    [82, 58],
  ],
  [
    [17, 27],
    [52, 22],
    [45, 48],
    [76, 42],
    [22, 58],
    [65, 62],
  ],
  [
    [16, 26],
    [44, 21],
    [53, 43],
    [77, 28],
    [30, 48],
    [80, 57],
    [46, 64],
  ],
];
const magnify = [
  1, 0.89, 0.9, 1.15, 1.12, 0.96, 0.95, 1, 1, 1, 1.13, 1.06, 1, 0.8, 1.12, 0.94,
];
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
function image(src) {
  const img = new Image();
  img.src = new URL(src, import.meta.url);
  return img.decode().then(() => img);
}
function flat(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function halo(ctx, x, y, r, tint) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, tint);
  g.addColorStop(1, "transparent");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function water(img, w, h, light) {
  const layer = flat(w, h),
    ctx = layer.getContext("2d", { alpha: false });
  const crop = Math.min(img.width / img.height, w / h),
    sw = crop * img.height;
  // Keep the entire sand bed, even in shallow landscape. When the sides
  // would both disappear, gently compress the panorama instead of losing it.
  const span = Math.min(img.width, Math.max(sw, img.width * 0.79));
  ctx.drawImage(img, (img.width - span) / 2, 0, span, img.height, 0, 0, w, h);
  if (light) {
    // The postcard paints its actors on this same context, unlike the live tank.
    ctx.save();
    ctx.fillStyle = light === 1 ? "#08154999" : "#25114c80";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "screen";
    halo(
      ctx,
      w * 0.75,
      h * 0.08,
      h * 0.67,
      light === 1 ? "#6493ff88" : "#d73a9999",
    );
    if (light === 2) {
      // Tilt the finished strip once. Tilting overlapping translucent columns
      // individually left seams across the sky on high resolution prints.
      const curtain = flat(310, 128),
        glow = curtain.getContext("2d");
      for (let i = 0; i < curtain.width; i++) {
        const y = 128 * (0.08 + 0.065 * Math.sin((i - 24) * 0.038));
        const g = glow.createLinearGradient(i, y - 24, i, y + 37);
        g.addColorStop(0, "#51ead100");
        g.addColorStop(
          0.48,
          `hsla(${166 + (128 * (i - 24)) / 260},93%,68%,.38)`,
        );
        g.addColorStop(1, "#64dbff00");
        glow.fillStyle = g;
        glow.fillRect(i, 0, 1, 128);
      }
      ctx.save();
      ctx.transform(1, 0, (-0.18 * w) / h, 1, w * 0.032, 0);
      ctx.drawImage(curtain, (-24 * w) / 260, 0, (w * 310) / 260, h);
      ctx.restore();
    }
    halo(ctx, w * 0.16, h * 0.98, h * 0.42, "#ff7b336b");
    ctx.restore();
  }
  return layer;
}
function sprite(
  ctx,
  atlas,
  id,
  x,
  y,
  size,
  flip = 1,
  angle = 0,
  squish = 1,
  cell = 256,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip, squish);
  ctx.drawImage(
    atlas,
    (id % 4) * cell,
    Math.floor(id / 4) * cell,
    cell,
    cell,
    -size / 2,
    -size / 2,
    size,
    size,
  );
  ctx.restore();
}
function guestTag(ctx, x, y, size) {
  ctx.save();
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = ctx.measureText("GUEST").width + size * 1.35,
    h = size * 1.52;
  const cx = clamp(x, w * 0.56, ctx.canvas.width - w * 0.56),
    cy = Math.min(ctx.canvas.height - h, y);
  ctx.fillStyle = "#082333";
  ctx.beginPath();
  ctx.roundRect(cx - w / 2 - 1, cy - h / 2 - 1, w + 2, h + 2, h / 2);
  ctx.fill();
  ctx.fillStyle = "#ffdf94";
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = "#1b3741";
  ctx.fillText("GUEST", cx, cy + size * 0.05);
  ctx.restore();
}
function scene(
  ctx,
  [, atlas, fox],
  v,
  t,
  { target = null, blink = null, edit = null } = {},
) {
  const { width: w, height: h } = ctx.canvas,
    scale = Math.min(h, w),
    list = v.guest === null ? v.fish : [...v.fish, v.guest],
    count = list.length,
    slots = layouts[count];
  // Drifting plankton, then the sand and its pool of warm lantern light.
  ctx.save();
  for (let i = 0; i < 52; i++) {
    const x = ((i * 0.618) % 1) * w + Math.sin(t * 0.67 + i) * 0.015 * w,
      y = h * (1 - ((t * (0.014 + (i % 5) * 0.004) + i * 0.237) % 1)),
      r = scale * (i % 7 === 0 ? 0.005 : 0.002);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.globalAlpha = 0.4 + 0.25 * Math.cos(i + t * 1.5);
    ctx.fillStyle = i % 3 ? "#e8ffff" : "#ffdf75";
    ctx.fill();
  }
  ctx.restore();
  const propSize = Math.min(w * 0.2, h * 0.245);
  const props = v.decor
    .map((p, id) => ({ id, p: edit?.id === id ? edit.at : p }))
    .filter((a) => a.p)
    .sort((a, b) => a.p[1] - b.p[1]);
  for (const { id, p } of props) {
    const x = (w * p[0]) / 100,
      y = (h * p[1]) / 100,
      s = propSize * magnify[12 + id];
    halo(ctx, x, y - s * 0.06, s * 0.48, "#001a31a6");
    sprite(ctx, atlas, id + 12, x, y - s * 0.42, s);
    if (id === 1 || id === 3)
      halo(
        ctx,
        x,
        y - s * (id === 3 ? 0.5 : 0.34),
        s * (0.52 + 0.04 * Math.sin(2 * t)),
        "#ffbb4177",
      );
    if (edit?.id === id) {
      ctx.beginPath();
      ctx.ellipse(x, y, s * 0.46, s * 0.07, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#ffe390";
      ctx.lineWidth = scale * 0.005;
      ctx.stroke();
    }
  }
  const call = target ? clamp((t - target.start) / 3, 0, 1) : 1,
    pull = Math.sin(Math.PI * call) ** 2;
  if (target && call < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - call;
    ctx.strokeStyle = "#e1ffec";
    ctx.lineWidth = scale * 0.004;
    ctx.beginPath();
    ctx.arc(
      w * target.x,
      h * target.y,
      scale * (0.022 + 0.115 * call),
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    ctx.restore();
  }
  list.forEach((id, i) => {
    const [sx, sy] = slots[i],
      phase = (0.48 + id * 0.017) * t + i * 2.7,
      guest = i === v.fish.length;
    const size =
      Math.min(
        w * (count > 4 ? 0.187 : 0.245),
        h * (count > 4 ? 0.206 : 0.289),
      ) * magnify[id];
    const dx = (count > 4 ? 0.032 : 0.072) * Math.sin(phase),
      dy = 0.029 * Math.sin(phase * 1.67 + i);
    let x = sx / 100 + dx,
      y = sy / 100 + dy;
    if (target) {
      x += (target.x - x) * pull * 0.56;
      y += (target.y - y) * pull * 0.54;
    }
    x = clamp(x * w, size * 0.55, w - size * 0.55);
    y = clamp(y * h, size * 0.66, h - size * 0.58);
    const flip =
      id === 8 ? 1 : (pull > 0.25 ? target.x * w < x : sx > 50) ? 1 : -1;
    if (guest) {
      halo(ctx, x, y, size * 0.82, "#ffcd63b0");
      ctx.font = `bold ${size * 0.2}px Georgia`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe49b";
      ctx.fillText("✦", x, y - size * 0.48);
    }
    sprite(
      ctx,
      id === 12 ? fox : atlas,
      id === 12 ? (pull > 0.65 ? 1 : 0) : id,
      x,
      y,
      id === 12 ? size * 1.13 : size,
      flip,
      0.076 * Math.sin(phase * 2.1),
      1 + (id === 8 ? 0.12 : 0.029) * Math.cos(phase * 4.5),
      id === 12 ? 512 : 256,
    );
    if (guest) guestTag(ctx, x, y + size * 0.48, Math.max(10, scale * 0.022));
    if (
      blink &&
      t - blink.start < 1.5 &&
      (blink.seat === i || blink.seat < 0)
    ) {
      const age = (t - blink.start) / 1.5;
      ctx.save();
      ctx.globalAlpha = 1 - age * age;
      ctx.fillStyle = "#ffe3a3";
      ctx.font = `bold ${size * 0.26}px Georgia`;
      ctx.textAlign = "center";
      ctx.fillText("♥", x, y - size * (0.32 + 0.24 * age));
      ctx.restore();
    }
  });
}
export function aquarium(canvas, { select, place, call, failed }) {
  const ctx = canvas.getContext("2d", { alpha: false }),
    reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let art,
    loading,
    view = null,
    background,
    light,
    frame = 0,
    time = 0,
    previous = 0,
    target = null,
    edit = null,
    drag = null,
    blink = null,
    chosen = null;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height];
  };
  function paint() {
    if (!view || !art || !ctx) return;
    const ratio = Math.min(
        2,
        devicePixelRatio,
        1500 / Math.max(1, canvas.clientWidth),
      ),
      w = Math.round(canvas.clientWidth * ratio),
      h = Math.round(canvas.clientHeight * ratio);
    if (!w || !h) return;
    if (
      !background ||
      w !== canvas.width ||
      h !== canvas.height ||
      light !== view.light
    ) {
      canvas.width = w;
      canvas.height = h;
      light = view.light;
      background = water(art[0], w, h, light);
    }
    ctx.drawImage(background, 0, 0);
    scene(ctx, art, view, reduce.matches ? 0 : time, {
      target: reduce.matches ? null : target,
      edit,
      blink: reduce.matches ? null : blink,
    });
  }
  function tick(now) {
    frame = 0;
    if (!view || !art || document.hidden || reduce.matches) return;
    if (now - previous >= 1000 / 32) {
      time += Math.min(0.09, (now - previous) / 1000);
      previous = now;
      paint();
    }
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = performance.now();
    if (view && art && !document.hidden) {
      paint();
      if (!reduce.matches) frame = requestAnimationFrame(tick);
    }
  }
  const observer = new ResizeObserver(() => {
    if (view) paint();
  });
  reduce.addEventListener("change", resume);
  document.addEventListener("visibilitychange", resume);
  function wave(x = 0.5, y = 0.45) {
    target = { x, y, start: time };
    blink = { seat: -1, start: time };
    call();
  }
  function cancel() {
    const id = drag;
    drag = null;
    if (id !== null && canvas.hasPointerCapture(id))
      canvas.releasePointerCapture(id);
    edit =
      chosen !== null && view?.decor[chosen]
        ? { id: chosen, at: view.decor[chosen] }
        : null;
    paint();
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || drag !== null || !view) return;
    const [x, y] = pos(e);
    canvas.focus({ preventScroll: true });
    if (chosen === null) {
      wave(x, y);
      return;
    }
    drag = e.pointerId;
    canvas.setPointerCapture(drag);
    const near = view.decor.findIndex(
      (p) =>
        p && Math.abs(p[0] - x * 100) < 7 && Math.abs(p[1] - 6 - y * 100) < 8,
    );
    if (near >= 0 && near !== chosen && view.decor[chosen]) {
      chosen = near;
      select(near);
    }
    edit = { id: chosen, at: shorePoint(x * 100, y * 100) };
    paint();
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId === drag) {
      edit.at = shorePoint(...pos(e).map((n) => n * 100));
      paint();
    }
  };
  canvas.onpointerup = (e) => {
    if (drag !== e.pointerId) return;
    const p = shorePoint(...pos(e).map((n) => n * 100));
    drag = null;
    place(chosen, ...p);
  };
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    if (e.pointerId === drag) cancel();
  };
  canvas.onkeydown = (e) => {
    if (chosen === null) {
      if (["Enter", " "].includes(e.key)) {
        e.preventDefault();
        wave();
      }
      return;
    }
    const move = {
      ArrowLeft: [-2, 0],
      ArrowRight: [2, 0],
      ArrowUp: [0, -2],
      ArrowDown: [0, 2],
      Enter: [0, 0],
    }[e.key];
    if (move) {
      e.preventDefault();
      const [x, y] = view.decor[chosen] || [50, 88];
      place(chosen, x + move[0], y + move[1]);
    }
  };
  return {
    async open() {
      if (!ctx) {
        failed();
        return false;
      }
      try {
        loading ??= Promise.all([
          image("./lagoon.webp"),
          image("./residents.webp"),
          image("./nori.webp"),
        ]);
        art = await loading;
      } catch {
        loading = null;
        failed();
        return false;
      }
      if (view) {
        observer.observe(canvas);
        resume();
      }
      return true;
    },
    set(v, prop = null) {
      view = v;
      chosen = prop;
      cancel();
    },
    heart(seat = -1) {
      blink = { start: time, seat };
    },
    close() {
      view = null;
      cancel();
      target = blink = background = null;
      observer.disconnect();
      resume();
      canvas.width = 1;
      canvas.height = 1;
    },
    async download() {
      if (!view || !art) throw Error("Artwork not ready");
      const card = flat(1600, 1000),
        c = card.getContext("2d"),
        w = 1552,
        h = 828;
      c.fillStyle = "#faf0da";
      c.fillRect(0, 0, card.width, card.height);
      const picture = water(art[0], w, h, view.light);
      scene(picture.getContext("2d"), art, view, 0);
      c.drawImage(picture, 24, 24);
      c.fillStyle = "#113c43";
      c.font = "italic bold 56px Georgia,serif";
      c.fillText("Pocket Reef", 48, 922);
      c.font = "bold 20px sans-serif";
      c.fillText(
        "L A N T E R N   D I V E R S     /     T I D E G L A S S   H A R B O R",
        51,
        963,
      );
      c.textAlign = "right";
      c.font = "bold 27px Georgia,serif";
      c.fillText(
        view.fish.map((id) => residents[id].name).join("  ·  "),
        1544,
        916,
        990,
      );
      c.fillStyle = "#8d5622";
      c.font = "italic 26px Georgia,serif";
      c.fillText(
        lights[view.light] +
          (view.guest === null
            ? ""
            : "   /   Visiting: " + residents[view.guest].name),
        1544,
        957,
      );
      const blob = await new Promise((done) => card.toBlob(done, "image/png"));
      if (!blob) throw Error("No print");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "pocket-reef.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    },
  };
}
