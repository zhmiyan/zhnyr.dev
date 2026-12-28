import { album } from "./album.js";
import { district, dist } from "./shared/world.js";
import { subjects, rare, composition, maxImage } from "./shared/afterglow.js";
import { text, show, announce } from "./hud.js";
const $ = (id) => document.getElementById(id);
const stars = (n) => "★".repeat(n) + "☆".repeat(3 - n);

// Copy only on a shutter press, synchronously after the painted WebGL frame.
// No permanent drawing buffer, camera permissions or network uploads.
function expose(canvas) {
  const print = document.createElement("canvas");
  const ctx = print.getContext("2d", { alpha: false });
  for (const edge of [1280, 900, 600]) {
    const ratio = Math.min(1, edge / Math.max(canvas.width, canvas.height));
    print.width = Math.round(canvas.width * ratio);
    print.height = Math.round(canvas.height * ratio);
    ctx.drawImage(canvas, 0, 0, print.width, print.height);
    const photo = print.toDataURL("image/jpeg", edge === 1280 ? 0.9 : 0.81);
    if (photo.length <= maxImage) return photo;
  }
  return null;
}
export function viewfinder({ guide, state, input, book, hud, face, sound }) {
  const film = guide.film;
  const stage = $("stage");
  let active = false,
    zoom = 1,
    pending = false,
    lastShot = null,
    timer,
    lastAir,
    lastWarp,
    lastQuest,
    shutterAt = -Infinity;
  const focus = () => stage.focus({ preventScroll: true });
  const canTrack = () =>
    state()?.phase === "dive" &&
    !state().quest &&
    !guide.run &&
    !guide.ferry.active;
  function view() {
    return {
      shots: film.shots,
      rareUnlocked: film.rareUnlocked,
      complete: film.complete,
      wake: film.wake,
      canTrack: canTrack(),
      pin: guide.photo?.id ?? null,
      air: lastAir ?? null,
      temporary: film.temporary,
    };
  }
  const pages = album({
    subjects,
    onTrack: route,
    onWake: (enabled) => {
      film.wear(enabled);
      pages.update(view());
    },
    onClose: () => {
      if (state()?.phase === "dive") focus();
    },
  });
  function clearProof() {
    clearTimeout(timer);
    show("print", false);
    $("proof").removeAttribute("src");
  }
  function magnify(value) {
    zoom = value;
    text("zoom", zoom + "×");
    $("zoom").setAttribute("aria-pressed", String(zoom > 1));
  }
  function use(value) {
    active = value;
    pending = false;
    clearProof();
    magnify(1);
    if (!active) guide.photoCourse(null);
    stage.toggleAttribute("data-lens", active);
    for (const id of ["finder", "open-album"]) show(id, active);
    show("open-map", !active);
    $("camera").setAttribute("aria-pressed", String(active));
    const label = active ? "Stow" : "Camera";
    $("camera").setAttribute("aria-label", active ? "Stow camera" : "Camera");
    text("camera-label", label);
    if (state()?.phase === "dive") {
      hud.update(state());
      focus();
    }
  }
  function route(id) {
    if (
      state()?.phase !== "dive" ||
      (id && !canTrack()) ||
      !guide.photoCourse(id)
    )
      return;
    pages.close();
    use(true);
    if (id) face();
  }
  function browse() {
    if (
      pages.showing ||
      state()?.phase === "waiting" ||
      (lastAir != null && lastAir < 25)
    )
      return;
    pending = false;
    clearProof();
    if (book.showing) book.dismiss();
    input.clear();
    if (!state()) film.refresh();
    pages.open(
      view(),
      lastShot || guide.photo?.id || film.next()?.id || rare.id,
    );
  }
  $("log-album").onclick = $("shore-album").onclick = browse;
  $("album").addEventListener("keydown", (e) => {
    if (
      e.code === "KeyB" &&
      !e.repeat &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.metaKey
    ) {
      e.stopPropagation();
      e.preventDefault();
      pages.close();
    }
  });
  function refresh(s) {
    if (s?.phase !== "dive") {
      if (active) use(false);
      if (lastWarp != null && pages.showing) pages.close();
      lastAir = lastWarp = null;
      const count = subjects.filter((a) => film.shots.has(a.id)).length;
      text(
        "film-tease",
        count
          ? `Night dive · ${count}/${subjects.length} portraits`
          : "Photograph the reef by lantern light",
      );
      show("shore-album", !s && film.shots.size > 0);
      if (pages.showing) pages.update(view());
      return;
    }
    const me = s.crew.find((a) => a.slot === s.you);
    const warp = lastWarp != null && lastWarp !== me.warp;
    const low = me.air < 25;
    const changed = lastAir !== me.air || lastQuest !== s.quest;
    lastQuest = s.quest;
    lastAir = me.air;
    lastWarp = me.warp;
    if (active && (guide.run || warp || low)) use(false);
    if (pages.showing) {
      if (warp || low) pages.close();
      else if (changed) pages.update(view());
    }
    $("camera").disabled = !!guide.run || guide.ferry.active || low;
  }
  function act(type) {
    if (type === "camera") {
      if (!$("camera").disabled) use(!active);
      return true;
    }
    if (type === "album") {
      browse();
      return true;
    }
    if (type === "zoom") {
      if (active) {
        magnify(zoom === 1 ? 1.6 : 1);
        focus();
      }
      return true;
    }
    if (!active) return false;
    if (type === "map") {
      use(false);
      return false;
    }
    if (type === "logbook") pending = false;
    if (type === "face") {
      clearProof();
      return false;
    }
    if (type !== "interact" && type !== "shutter") return false;
    if (!pending && performance.now() - shutterAt > 450) {
      pending = true;
      focus();
    }
    return true;
  }
  function develop(canvas, at, a, rating, litId) {
    pending = false;
    shutterAt = performance.now();
    const lit = !!a && a.id === litId,
      crew = lit && state().beacon?.by !== state().you;
    const complete = film.complete,
      unlocked = film.rareUnlocked;
    let id;
    try {
      const image = expose(canvas);
      id = film.keep({
        id: a?.id || "postcard",
        image,
        stars: rating,
        depth: Math.max(0, -at[1]),
        lit,
        crew,
      });
    } catch {
      /* An unavailable graphics buffer must not stop the dive. */
    }
    if (!id) {
      use(false);
      announce("No exposure. Try another shot.");
      return;
    }
    lastShot = id;
    const next = film.next();
    if (a && guide.photo === a && canTrack()) {
      guide.photoCourse(next?.id ?? null);
      // Retain creative zoom on scenic shots, but start each new assignment wide.
      if (next) magnify(1);
    }
    hud.update(state());
    const finish = film.complete && !complete;
    const revealed = film.rareUnlocked && !unlocked;
    sound.cue(finish ? "afterglow" : revealed ? "discovery" : "shutter");
    clearProof();
    $("proof").src = film.shots.get(id).image;
    text(
      "result",
      finish
        ? "Aurora wake unlocked!"
        : revealed
          ? "A sea dragon appeared!"
          : a
            ? `${a.name} ${stars(rating)}`
            : "Tideglass postcard",
    );
    text(
      "next-print",
      film.temporary
        ? "This tab only · Download in Album"
        : finish
          ? "Stow your camera and swim to see it"
          : id === "postcard"
            ? a
              ? "Best kept · this shot is a postcard"
              : "Saved in Album · replaces last postcard"
            : guide.photo
              ? `Tap compass for ${guide.photo.name}`
              : crew
                ? "Lit by a friend · View in Album"
                : "View in Album",
    );
    show("print", true);
    timer = setTimeout(clearProof, finish || revealed ? 5400 : 3000);
  }
  // Projection and score belong to this very frame, not the last network tick
  // or the direction of a pin. You can take a portrait without tracking it.
  function frame(canvas, camera, projected, litId) {
    const at = camera.position.toArray();
    const scale =
      camera.projectionMatrix.elements[5] / Math.min(camera.aspect, 1);
    const pin = canTrack() ? guide.photo : null;
    let subject = null,
      rating = 0,
      reading = null,
      tracked = null;
    for (const a of subjects) {
      if (a === rare && !film.rareUnlocked) continue;
      if (a !== pin && dist(at, a.at) > 7) continue;
      projected.fromArray(a.at).project(camera);
      const meter = composition(district, a, at, projected, scale, litId);
      if (a === pin) tracked = meter;
      if (
        meter.stars > rating ||
        (meter.stars && meter.stars === rating && a === pin)
      ) {
        subject = a;
        rating = meter.stars;
        reading = meter;
      }
    }
    const name = subject?.name || pin?.name || "Free camera";
    const actor = state().beacon;
    reading ??= tracked;
    const range = reading ? `${reading.near}–${reading.far} m` : "";
    let hint = "Snap a postcard or track in Album";
    if (reading) {
      text("range-readout", `${reading.gap.toFixed(1)} m`);
      switch (reading.adjust) {
        case "snap":
          hint = `${actor.by === state().you ? "Glowing" : "Crew light"} · ${Math.ceil((actor.until - state().now) / 1000)} s · Snap!`;
          break;
        case "pulse":
          hint = "Pulse for a pose · or snap now";
          break;
        case "aim":
          hint = "Tap compass to center your subject";
          break;
        case "wide":
          hint =
            zoom > 1
              ? `Zoom out to 1× · or back up to ${range}`
              : `Back up to ${range}`;
          break;
        case "back":
          hint = `Back up to ${range}`;
          break;
        case "blocked":
          hint = "Reef in the way · follow the compass";
          break;
        case "closer":
          hint = `Swim closer · aim from ${range}`;
          break;
      }
    } else text("range-readout", "");
    // Fit the corners to the current subject; stars still use the entire photo.
    const bracket =
      reading && rating
        ? Math.min(
            72,
            Math.max(
              30,
              Math.round(((subject.radius * scale) / reading.gap) * 100 + 5),
            ),
          )
        : 45;
    const holder = $("finder");
    if (holder.dataset.frame !== String(bracket)) {
      holder.dataset.frame = String(bracket);
      holder.style.setProperty("--frame", bracket + "vmin");
    }
    text("focus-name", name);
    text("rating", subject ? stars(rating) : "");
    text("focus-tip", hint);
    if ($("finder").dataset.stars !== String(rating))
      $("finder").dataset.stars = String(rating);
    if (pending) develop(canvas, at, subject, rating, litId);
  }
  return {
    act,
    refresh,
    frame,
    browse,
    follow: () => route((film.next() || subjects[0]).id),
    stow() {
      if (active) use(false);
    },
    cancel() {
      pending = false;
    },
    get showing() {
      return pages.showing;
    },
    get active() {
      return active;
    },
    get zoom() {
      return zoom;
    },
  };
}
