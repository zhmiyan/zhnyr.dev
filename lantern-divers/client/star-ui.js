import { tides, canSail } from "./shared/starfall.js";
import { district, atDock, airSource } from "./shared/world.js";
import { announce, show, text } from "./hud.js";
import { bindDiveAction } from "./input.js";

const $ = (id) => document.getElementById(id);
function option(parent, label, callback) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.onclick = callback;
  $(parent).append(b);
  return b;
}
export function starUI({ input, book, guide, sound, finder, state }) {
  const sky = guide.sky,
    desk = $("skiff"),
    water = $("sky-drag");
  let drag = null,
    aim = 0,
    lastTime = 0;
  const swatches = [{ paint: "Honey", color: "#ffc47c" }, ...tides].map(
    ({ paint, color }, n) => {
      const b = option("lamp-colors", paint, () => {
        sky.wear(n - 1);
        wardrobe();
      });
      b.dataset.paint = String(n - 1);
      b.style.setProperty("--lamp", color);
      return b;
    },
  );
  const chapters = tides.map((wave, i) => {
    const b = option("sky-chapters", `${i + 1} · ${wave.paint}`, () => {
      if (sky.select(i)) panel();
    });
    b.dataset.tide = i;
    return b;
  });
  function wardrobe() {
    for (const [n, b] of swatches.entries()) {
      b.hidden = n > sky.completed;
      b.setAttribute("aria-pressed", String(sky.paint === n - 1));
    }
    show("lamp-colors", sky.completed > 0);
  }
  function tally() {
    text("sky-hit", `★ ${sky.caught} / ${sky.wave.need}`);
    text("sky-score", `${sky.score} pts`);
    text(
      "sky-chain",
      sky.streak >= 2
        ? `×${sky.streak} streak`
        : `${sky.next ? sky.wave.count - sky.next.index : 0} left`,
    );
    const n = sky.next;
    show("star-landing", !!n);
    if (n) {
      const mark = $("star-landing");
      mark.style.left = `${(n.x + 1) * 50}%`;
      const lane = Math.round(n.x / 0.356) + 3;
      if (mark.dataset.drop !== String(n.index)) {
        mark.dataset.drop = n.index;
        mark.setAttribute(
          "aria-label",
          `Star ${n.index + 1}, lane ${lane} of 5`,
        );
      }
      mark.dataset.aligned = String(
        Math.abs(n.x - sky.x) <= (sky.field ? 0.49 : sky.calm ? 0.222 : 0.167),
      );
    }
    const ready = sky.cooldown === 0;
    $("star-pulse").setAttribute("aria-disabled", String(!ready));
    text("star-pulse", ready ? "Pulse" : `${sky.cooldown.toFixed(1)} s`);
    const recent = sky.recent;
    const pop = recent && sky.time - recent.at < 0.76;
    show("sky-points", !!pop);
    if (pop) {
      $("sky-points").style.left = `${(recent.x + 1) * 50}%`;
      text("sky-points", recent.hit ? "+" + recent.gain : "Splash");
    }
  }
  function panel() {
    const { phase, wave, index } = sky,
      running = phase === "sailing",
      paused = phase === "paused",
      won = phase === "won",
      over = won || phase === "missed",
      next = won && index < tides.length - 1;
    desk.dataset.phase = phase;
    text("tide-name", `TIDE ${index + 1} / ${tides.length}`);
    show("sky-panel", !running);
    show("sky-controls", running);
    show("star-tally", running);
    show("sky-pause", running);
    show("sky-drag", running);
    if (running) {
      lastTime = 0;
      delete $("star-landing").dataset.drop;
      tally();
      desk.focus({ preventScroll: true });
      return;
    }
    show("star-landing", false);
    show("sky-points", false);
    text(
      "sky-kicker",
      paused
        ? "Anchored"
        : over
          ? `${sky.caught} caught · ${sky.score} pts · best ${sky.best[index]}`
          : `${wave.name} · best ${sky.best[index]}`,
    );
    text(
      "sky-round",
      paused
        ? "Catch your breath"
        : won
          ? sky.newColor
            ? `${wave.paint} light unlocked`
            : "Safe passage"
          : over
            ? "Another night?"
            : "Catch the star shower",
    );
    text(
      "sky-note",
      paused
        ? `${sky.caught} caught · ${sky.score} pts. Resume here or end this round with Back to dive.`
        : won
          ? `${wave.paint} is yours. Change lantern colors in the logbook.`
          : `Catch ${wave.need} of ${wave.count} stars to earn ${wave.paint} light.${wave.wind ? " Watch the wind." : ""}`,
    );
    show("sky-help", !over && !paused);
    show("sky-chapters", !paused);
    show("slow-label", !paused);
    $("sky-calm").checked = sky.calm;
    chapters.forEach((b, i) => {
      b.disabled = i > sky.completed;
      b.setAttribute("aria-pressed", String(i === index));
    });
    text(
      "star-launch",
      paused ? "Resume" : next ? "Next tide" : over ? "Try again" : "Cast off",
    );
    show("star-again", next);
    if (over || paused) $("star-launch").focus({ preventScroll: true });
  }
  function dismiss() {
    drag = null;
    if (desk.open) desk.close();
    if (state()?.phase === "dive") $("stage").focus({ preventScroll: true });
  }
  function close() {
    sky.close();
    dismiss();
  }
  function refresh(s, event) {
    if (!sky.openNow && desk.open) dismiss();
    if (event?.moored)
      announce(
        "Crew request! Your tide is paused. Resume at the mooring in Logbook.",
      );
    if (!s) {
      wardrobe();
      text(
        "star-tease",
        sky.completed ? `${sky.completed}/3 lanterns` : "Catch falling stars",
      );
      return;
    }
    const allowed = canSail(district, s) && !guide.ferry.active && !guide.run;
    const held = sky.phase === "moored";
    const me = s.phase === "dive" && s.crew.find((m) => m.slot === s.you);
    const hint = allowed
      ? held
        ? "Your next star is waiting."
        : "Catch falling stars for lantern colors."
      : s.quest
        ? "Finish the current request first."
        : guide.ferry.active || guide.run
          ? "Pause your crossing or stop Starwake first."
          : me && atDock(district, me.pos) && !airSource(district, me.pos)
            ? "You’re at the mooring. Close the logbook, then hold Up or Space to surface."
            : "Surface at the mooring between requests.";
    text("skiff-launch", held ? "Resume Starfall" : "Play Starfall");
    $("skiff-launch").disabled = !allowed;
    text(
      "star-access",
      held
        ? `Tide ${sky.index + 1} on hold · ${sky.score} pts. ${hint} Leaving this dive ends the round.`
        : hint,
    );
    if (book.showing) wardrobe();
  }
  function open() {
    if (!guide.castSkiff(state())) return;
    input.clear();
    book.dismiss();
    finder.stow();
    desk.showModal();
    panel();
  }
  function play(replay = false) {
    if (sky.phase === "paused") sky.resume();
    else {
      if (!replay && sky.phase === "won" && sky.index < tides.length - 1)
        sky.select(sky.index + 1);
      if (!sky.begin()) return;
      aim = 0;
      sound.cue("launch");
    }
    panel();
  }
  function pause() {
    if (sky.phase !== "sailing") return;
    drag = null;
    sky.pause();
    panel();
  }
  function pulse() {
    if (sky.pulse()) {
      sound.cue("echo");
      tally();
    }
  }
  function steer(pos) {
    if (sky.phase !== "sailing") return;
    aim = Math.max(-0.712, Math.min(0.712, pos));
    sky.aim(aim);
  }
  const row = (side) => steer((Math.round(aim / 0.356) + side) * 0.356);
  $("sky-back").onclick = close;
  $("skiff-launch").onclick = open;
  $("sky-pause").onclick = pause;
  $("star-launch").onclick = () => play();
  $("star-again").onclick = () => play(true);
  $("sky-calm").onchange = (e) => sky.calmSea(e.target.checked);
  bindDiveAction($("skiff-left"), () => row(-1));
  bindDiveAction($("skiff-right"), () => row(1));
  bindDiveAction($("star-pulse"), pulse);
  function seek(e) {
    const r = water.getBoundingClientRect();
    steer((2 * (e.clientX - r.left)) / r.width - 1);
  }
  water.onpointerdown = (e) => {
    if (drag !== null || e.button !== 0) return;
    e.preventDefault();
    drag = e.pointerId;
    water.setPointerCapture(drag);
    seek(e);
  };
  water.onpointermove = (e) => {
    if (drag === e.pointerId) seek(e);
  };
  water.onlostpointercapture =
    water.onpointercancel =
    water.onpointerup =
      (e) => {
        if (e.pointerId === drag) drag = null;
      };
  desk.oncancel = (e) => {
    e.preventDefault();
    if (sky.phase === "sailing") pause();
    else close();
  };
  desk.onkeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === "KeyP" && !e.repeat) {
      if (sky.phase === "paused") play();
      else pause();
      return;
    }
    if (sky.phase !== "sailing") return;
    if (["ArrowLeft", "KeyA"].includes(e.code)) row(-1);
    else if (["ArrowRight", "KeyD"].includes(e.code)) row(1);
    else if (
      e.code === "KeyF" ||
      (e.code === "Space" && !e.target.closest("button"))
    ) {
      if (!e.repeat) pulse();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };
  window.addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  function frame(now) {
    if (sky.phase !== "sailing") return;
    const e = sky.tick(lastTime ? (now - lastTime) / 1000 : 0);
    lastTime = now;
    if (sky.phase !== "sailing") {
      sound.cue(sky.phase === "won" ? "bank" : "air");
      panel();
      wardrobe();
      return;
    }
    if (e?.hit) sound.cue("gate");
    tally();
  }
  return { open, refresh, frame, pause };
}
