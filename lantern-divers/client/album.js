// Cut-paper keys for the unexposed plates. The fourth stays under seal.
const emblems = {
  puffer:
    "M25 36 22 24 35 28Q42 24 49 24L55 14 61 25 74 23 73 31Q81 36 84 42Q90 36 98 37L95 49 98 61Q91 62 84 57Q81 66 70 71L71 80 60 76Q51 79 42 76L32 80 31 71Q21 65 19 56L11 52 18 47 12 41ZM30 41a5 5 0 1 0 10 0 5 5 0 1 0-10 0M49 53Q55 47 66 48Q65 57 60 61ZM50 34a3 3 0 1 0 6 0 3 3 0 1 0-6 0M62 39a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M41 62a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  cuttle:
    "M34 42Q33 34 43 31C51 30 48 21 63 23Q81 16 94 31Q90 50 76 56C68 64 60 57 55 64L46 66Q54 81 40 84Q47 79 40 69Q37 80 23 75Q35 74 33 65C9 81 14 51 4 73Q4 58 17 62Q23 65 26 59C11 59 21 35 9 46Q16 32 23 46Q27 42 34 42ZM27 52a5 5 0 1 0 10 0 5 5 0 1 0-10 0M42 36Q53 39 54 54Q58 39 42 36M54 31Q64 34 65 47Q68 32 54 31M66 28Q75 30 76 40Q79 26 66 28",
  horse:
    "M27 38 43 27Q42 17 51 16L52 6 58 13 65 8 65 17 75 16 70 23 78 28 70 32Q65 35 64 41L78 37 72 45 80 47 68 56Q69 66 57 74C47 82 60 91 66 82Q68 77 61 79Q66 72 72 79C77 95 43 102 42 82Q41 74 45 70Q31 56 52 38Q56 32 49 34L30 45ZM51 24a3 3 0 1 0 6 0 3 3 0 1 0-6 0M43 54 59 49Q54 55 43 54M43 59 60 56Q54 62 43 59",
  dragon:
    "M7 38 24 30 27 22 21 8 34 17 40 4 46 18 58 12 51 27Q64 34 59 47Q75 45 86 30Q83 45 73 50L84 50 70 59 78 63 64 66C53 77 27 76 40 86C52 95 82 68 99 86Q91 84 85 89Q87 86 90 84C70 81 54 104 33 91Q19 80 39 69L19 71 27 63 11 58Q29 60 44 53Q53 38 34 39L11 45ZM31 29a4 4 0 1 0 8 0 4 4 0 1 0-8 0M41 18l4 5-5 5-4-5ZM59 55 42 62Q52 63 59 55",
  locked:
    "M33 44V34a17 17 0 0 1 34 0V44H74V80H26V44ZM40 44H60V34a10 10 0 0 0-20 0ZM50 50Q52 60 61 61Q52 63 50 73Q48 63 39 61Q48 60 50 50",
};
const crest =
  "M50 5Q54 42 83 47Q54 50 50 76Q46 50 17 47Q46 42 50 5M11 59Q30 54 43 71Q22 63 11 59M89 59Q70 54 57 71Q78 63 89 59M19 74Q50 86 81 74Q50 101 19 74M26 17 36 33 20 23ZM74 17 64 33 80 23Z";
function mark(d, color = "currentColor") {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg"),
    path = document.createElementNS(ns, "path");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("fill", color);
  path.setAttribute("fill-rule", "evenodd");
  path.setAttribute("d", d);
  svg.append(path);
  return svg;
}
function add(parent, tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  if (tag === "button") node.type = "button";
  parent.append(node);
  return node;
}

// A full-bleed exposure inside a ruled mount; never crop a phone's portrait.
// The postmark and all lettering live on the paper, not over the player's shot.
function postcard(photo, subject, shot) {
  const card = document.createElement("canvas");
  const ratio = photo.naturalHeight / photo.naturalWidth;
  const width = 1500,
    margin = 60,
    bottom = margin + Math.round(1380 * Math.min(2.5, ratio));
  card.width = width;
  card.height = bottom + 224;
  const c = card.getContext("2d");
  const ink = "#113c43",
    brass = "#ab7135",
    red = "#a34832";
  c.fillStyle = "#faf1d8";
  c.fillRect(0, 0, width, card.height);
  // Alternating slashes along the deckle, like old airmail stationery.
  for (let x = 0; x < width; x += 60) {
    c.fillStyle = x % 120 ? red : ink;
    for (const y of [0, card.height - 16]) {
      c.beginPath();
      c.moveTo(x, y + 16);
      c.lineTo(x + 16, y);
      c.lineTo(x + 46, y);
      c.lineTo(x + 30, y + 16);
      c.fill();
    }
  }
  c.strokeStyle = brass;
  c.lineWidth = 2;
  c.strokeRect(32, 32, 1436, card.height - 64);
  c.strokeStyle = ink;
  c.strokeRect(52, 52, 1396, bottom - 44);
  const w = Math.min(1380, (bottom - margin) / ratio);
  c.drawImage(photo, (width - w) / 2, margin, w, bottom - margin);
  c.translate(0, bottom);
  function label(text, x, y, font, color, maxWidth) {
    c.fillStyle = color;
    c.font = font;
    c.fillText(text, x, y, maxWidth);
  }
  label(subject.name, 60, 99, "bold 76px Georgia, serif", ink, 775);
  const place = shot.stars ? "TIDEGLASS HARBOR" : "OPEN WATER";
  label(
    `${place}  /  ${shot.depth.toFixed(1)} m`,
    64,
    155,
    "bold 32px monospace",
    ink,
    570,
  );
  if (shot.stars)
    label("★ ".repeat(shot.stars), 635, 155, "36px serif", brass, 150);
  c.textAlign = "center";
  label("Afterglow", 1060, 105, "italic 66px Georgia, serif", ink, 344);
  label(
    "L A N T E R N   D I V E R S",
    1060,
    151,
    "bold 22px monospace",
    ink,
    340,
  );
  // The same star over water as the album's bookplate, in vermilion ink.
  c.translate(1350, 100);
  c.rotate(-0.18);
  c.scale(0.92, 0.92);
  c.strokeStyle = red;
  for (const r of [66, 75]) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.lineWidth = r === 75 ? 5 : 2;
    c.stroke();
  }
  c.translate(-50, -48);
  c.fillStyle = red;
  c.fill(new Path2D(crest));
  return card.toDataURL("image/jpeg", 0.95);
}

export function album({ subjects, onTrack, onWake, onClose }) {
  const dialog = document.getElementById("album");
  const head = add(dialog, "div", "ag-head");
  head.append(mark(crest));
  const title = add(head, "div");
  add(title, "p", "over", "WILDLIFE ALBUM");
  add(title, "h2", null, "Afterglow");
  const air = add(head, "span", "ag-air"),
    back = add(head, "button", null, "Back");
  back.autofocus = true;
  const pages = add(dialog, "div", "ag-pages"),
    roll = add(pages, "div", "ag-roll"),
    print = add(roll, "div", "ag-print"),
    proof = add(print, "div", "ag-proof"),
    strip = add(roll, "div", "ag-strip");
  strip.setAttribute("role", "group");
  strip.setAttribute("aria-label", "Contact sheet");
  const notes = add(pages, "div", "ag-notes"),
    entry = add(notes, "div", "ag-entry"),
    line = add(entry, "div", "ag-line"),
    plate = add(line, "span"),
    count = add(line, "span"),
    name = add(entry, "h3"),
    caption = add(entry, "p", "ag-caption"),
    stars = add(caption, "span"),
    detail = add(caption, "span"),
    note = add(entry, "p", "ag-note");
  name.setAttribute("aria-live", "polite");
  const downloads = add(notes, "div", "ag-actions ag-downloads"),
    save = add(downloads, "button", "primary", "Download postcard"),
    original = add(downloads, "button", "ag-original", "Original JPEG"),
    actions = add(notes, "div", "ag-actions"),
    protect = add(actions, "button", "ag-protect"),
    track = add(actions, "button"),
    clear = add(actions, "button", null, "Clear pin"),
    next = add(actions, "button", "ag-next", "Next ›");
  const retakes = add(
    notes,
    "p",
    "ag-retakes",
    "Only a higher rating replaces a protected portrait. Ties go to the postcard.",
  );
  retakes.id = "ag-retakes";
  original.setAttribute("aria-label", "Download original JPEG");
  protect.setAttribute("aria-label", "Protect portrait");
  protect.setAttribute("aria-describedby", retakes.id);
  const error = add(notes, "p", "ag-limit");
  error.setAttribute("role", "status");
  const warning = add(
    notes,
    "p",
    "ag-limit",
    "Some photos or changes may only last in this tab. Download your favorites before leaving.",
  );
  const limit = add(
    notes,
    "p",
    "ag-limit",
    "Finish the request or pause your route to track wildlife.",
  );
  const tips = add(notes, "div", "ag-tips"),
    touch = matchMedia("(pointer:coarse)").matches;
  for (const [i, tip] of [
    "Frame one animal in clear water.",
    "Center it at about half the frame.",
    `Pulse${touch ? "" : " (F)"} within 6 m, then snap that pose within 8 s. A crewmate’s pulse works too.`,
  ].entries()) {
    const row = add(tips, "p");
    add(row, "b", null, "★".repeat(i + 1));
    add(row, "span", null, tip);
  }
  add(
    tips,
    "p",
    "ag-keys",
    touch
      ? "Tap compass to aim · Snap to shoot"
      : "V Camera / stow   R Aim   E Snap",
  );
  const footer = add(notes, "div", "ag-footer"),
    progress = add(footer, "p"),
    wake = add(footer, "button", "ag-wake");
  const rare = subjects.at(-1);
  const free = { id: "postcard", name: "Tideglass Harbor" };
  let view = null,
    selected,
    previous = [];
  const locked = (a) => a === rare && !view.rareUnlocked;
  const slots = () =>
    view.shots.has(free.id) ? [...subjects, free] : subjects;
  const cells = [...subjects, free].map((a) => {
    const b = add(strip, "button");
    b.dataset.photo = a.id;
    b.onclick = () => select(a);
    return { a, b, thumb: add(b, "span") };
  });
  // Keep the image alive across readings and allow only local camera frames.
  function showFrame(holder, a, shot) {
    const image = shot?.image,
      icon = locked(a) ? "locked" : a.id;
    if (image && /^data:image\/jpeg;base64,/i.test(image)) {
      if (holder.firstChild?.getAttribute("src") === image) return;
      const photo = new Image();
      photo.alt = holder === proof ? `Photograph of ${a.name}` : "";
      if (holder === proof) photo.onload = ready;
      photo.onerror = () => {
        photo.hidden = true;
        if (photo.parentNode === proof) ready();
      };
      photo.src = image;
      holder.replaceChildren(photo);
    } else if (
      holder.dataset.icon !== icon ||
      holder.firstChild?.tagName !== "svg"
    ) {
      holder.dataset.icon = icon;
      holder.replaceChildren(
        mark(emblems[icon] ?? crest, locked(a) ? "#d4c8a6" : a.color),
      );
    }
  }
  // A crew request or a change in another tab can remove a focused action.
  // Keep the keyboard in the album so its shortcuts still work.
  function action(button, visible, enabled = true) {
    if ((!visible || !enabled) && document.activeElement === button)
      back.focus({ preventScroll: true });
    button.hidden = !visible;
    button.disabled = !visible || !enabled;
  }
  function ready() {
    if (!view) return;
    const photo = proof.firstChild,
      exposed = photo.tagName === "IMG",
      loaded = photo.complete && photo.naturalWidth > 0;
    action(save, exposed, loaded);
    action(original, exposed, loaded);
    downloads.hidden = !exposed;
    const portrait = exposed && selected !== free && !!view.shots.protect;
    retakes.hidden = !portrait;
    action(protect, portrait, loaded || !!view.shots.get(selected.id)?.protected);
    if (exposed && photo.complete && !loaded)
      error.textContent = "Print unavailable. Try taking another photo.";
  }
  function download(raw) {
    try {
      const photo = proof.firstChild,
        link = document.createElement("a");
      // The proof is already the saved JPEG. Never recompress the original.
      const src = raw
        ? photo.src
        : postcard(photo, selected, view.shots.get(selected.id));
      if (!/^data:image\/jpeg;base64,/i.test(src)) throw Error("Empty print");
      link.href = src;
      link.download = `afterglow-${selected.id}${raw ? "-original" : ""}.jpg`;
      link.click();
      error.textContent = "";
    } catch {
      error.textContent = "Couldn’t download this photo. Try again.";
    }
  }
  save.onclick = () => download(false);
  original.onclick = () => download(true);
  protect.onclick = () => {
    const change = view.shots.protect(
      selected.id,
      protect.getAttribute("aria-pressed") !== "true",
    );
    update({ ...view, ...change });
    if (!change)
      error.textContent =
        "This portrait changed in another tab. Check the new photo first.";
  };
  function select(a) {
    selected = a;
    notes.scrollTop = 0;
    render();
  }
  function render() {
    error.textContent = "";
    const sealed = locked(selected),
      scenic = selected === free;
    for (const { a, b, thumb } of cells) {
      const shot = !locked(a) && view.shots.get(a.id);
      action(b, a !== free || !!shot);
      if (b.hidden) continue;
      let label = locked(a)
        ? "Locked subject"
        : a === free
          ? "Latest postcard"
          : `${a.name} · ${shot ? `${shot.stars} of 3 stars` : "No photo"}`;
      if (shot?.protected) label += " · Protected";
      b.setAttribute("aria-label", label);
      b.title = label;
      b.setAttribute("aria-pressed", String(selected === a));
      b.classList.toggle("pinned", a.id === view.pin);
      b.classList.toggle("ag-protected", !!shot?.protected);
      showFrame(thumb, a, shot);
    }
    const shot = !sealed && view.shots.get(selected.id);
    showFrame(proof, selected, shot);
    protect.setAttribute("aria-pressed", String(!!shot?.protected));
    protect.textContent = shot?.protected ? "Protected" : "Protect";
    ready();
    const total = subjects.filter(
      (a) => !locked(a) && view.shots.has(a.id),
    ).length;
    plate.textContent = scenic
      ? "Postcard"
      : `Plate 0${subjects.indexOf(selected) + 1}`;
    count.textContent = `${total}/${subjects.length} portraits`;
    const title = sealed ? "Hidden subject" : selected.name;
    if (name.textContent !== title) name.textContent = title;
    const n = shot?.stars ?? 0;
    stars.hidden = sealed || scenic;
    stars.textContent = "★".repeat(n) + "☆".repeat(3 - n);
    stars.setAttribute("aria-label", `${n} of 3 stars`);
    detail.textContent = sealed
      ? "Locked"
      : shot
        ? `${shot.depth.toFixed(1)} m · ${shot.crew ? "Crew Pulse" : shot.lit ? "Pulse-lit" : "Ambient light"}`
        : selected.hint;
    note.textContent = sealed
      ? "Photograph the first three species to reveal the last one."
      : scenic
        ? "Your latest free shot or retake. The next postcard replaces it."
        : shot
          ? selected.note
          : "Track this subject, then follow the marker and aim from 3–6 m away.";
    track.textContent = shot ? "Track" : "Track subject";
    track.className = shot ? "" : "primary";
    action(
      track,
      !sealed && !scenic && view.pin !== selected.id && view.air != null,
      !!view.canTrack,
    );
    if (track.hidden) delete track.dataset.trackPhoto;
    else track.dataset.trackPhoto = selected.id;
    action(clear, !!view.pin);
    warning.hidden = !view.temporary;
    limit.hidden = view.canTrack || view.air == null;
    progress.textContent = view.complete
      ? "All four portraits collected."
      : view.rareUnlocked
        ? "Photograph the Crown sea dragon to earn the aurora wake."
        : "Three portraits reveal the fourth subject. All four unlock the aurora wake.";
    action(wake, view.complete);
    wake.textContent = `Aurora wake · ${view.wake ? "On" : "Off"}`;
    wake.setAttribute("aria-pressed", String(view.wake));
  }
  function update(v) {
    if (!dialog.open) return;
    view = v;
    air.hidden = v.air == null;
    air.textContent = air.hidden ? "" : `Air ${v.air}%`;
    air.classList.toggle("low", v.air < 35);
    // The live dive updates air far more often than it changes plates.
    const fields = [
      v.air == null,
      v.rareUnlocked,
      v.complete,
      v.wake,
      v.canTrack,
      v.pin,
      v.temporary,
      ...cells.map(({ a }) => v.shots.get(a.id)),
    ];
    if (fields.every((x, i) => x === previous[i])) return;
    previous = fields;
    if (selected === free && !v.shots.has(free.id)) selected = subjects[0];
    render();
  }
  function close() {
    if (!view) return;
    view = null;
    dialog.close();
    onClose();
  }
  function open(v, id) {
    previous = [];
    selected =
      id === free.id && v.shots.has(id)
        ? free
        : (subjects.find((a) => a.id === (id ?? v.pin)) ??
          subjects.find((a) => !v.shots.has(a.id)) ??
          subjects[0]);
    if (!dialog.open) dialog.showModal();
    update(v);
    notes.scrollTop = pages.scrollTop = 0;
  }
  next.onclick = () => {
    const all = slots();
    select(all[(all.indexOf(selected) + 1) % all.length]);
  };
  strip.onkeydown = (e) => {
    const all = slots(),
      index = all.findIndex((a) => a.id === e.target.dataset.photo);
    if (index < 0 || e.ctrlKey || e.metaKey || e.altKey) return;
    const dest = {
      Home: 0,
      End: all.length - 1,
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
    }[e.key];
    if (dest == null) return;
    e.preventDefault();
    const { a, b } = cells[(dest + all.length) % all.length];
    b.focus();
    select(a);
  };
  wake.onclick = () => {
    if (view.complete) onWake(!view.wake);
  };
  track.onclick = () => {
    onTrack(selected.id);
    close();
  };
  clear.onclick = () => {
    onTrack(null);
    close();
  };
  back.onclick = close;
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  dialog.onclose = () => {
    if (!dialog.open) close();
  };
  return {
    open,
    update,
    close,
    get showing() {
      return dialog.open;
    },
  };
}
