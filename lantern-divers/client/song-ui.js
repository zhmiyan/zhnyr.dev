import { chart } from "./chart.js";
import { coats } from "./content/soundings.js";
const $ = (id) => document.getElementById(id);
export function songUI({
  guide,
  book,
  input,
  sound,
  hud,
  state,
  face,
  announce,
}) {
  const song = guide.song,
    map = $("chart"),
    piano = $("chorus"),
    keys = [...$("keys").querySelectorAll("button")];
  let timer = 0,
    playing = false,
    help = false;
  // An input immediately returns the camera to the swimmer, without recapturing the mouse.
  let returnTimer;
  function endReunion() {
    clearTimeout(returnTimer);
    delete $("stage").dataset.reunion;
    window.removeEventListener("keydown", endReunion, true);
    window.removeEventListener("pointerdown", endReunion, true);
  }
  function reunion() {
    endReunion();
    $("stage").dataset.reunion = "";
    window.addEventListener("keydown", endReunion, true);
    window.addEventListener("pointerdown", endReunion, true);
    returnTimer = setTimeout(endReunion, 6500);
  }
  function stop() {
    clearTimeout(timer);
    playing = false;
    keys.forEach((key) => {
      key.disabled = false;
      key.classList.remove("lit");
    });
  }
  function dismiss() {
    stop();
    song.resetPhrase();
    if (piano.open) piano.close();
    if (map.open) map.close();
    if (state()?.phase === "dive") $("stage").focus({ preventScroll: true });
  }
  for (const dialog of [map, piano])
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      dismiss();
    });
  $("chart-close").onclick = $("song-close").onclick = dismiss;
  function route(id) {
    const s = state();
    if (s?.phase !== "dive" || (id && s.quest) || !guide.sail(id)) return;
    dismiss();
    hud.update(s);
    face();
    if (song.pin)
      announce(
        song.pin === song.well
          ? "Surface at the Moonwell to answer the song."
          : `${song.pin.name} · Swim toward the marker. Pulse within 3 m.`,
      );
    else announce("Course cleared.");
  }
  function rescue(id) {
    const s = state();
    if (!guide.rescue(s, id)) return;
    dismiss();
    hud.update(s);
    face();
    const a = guide.nets.pin;
    announce(
      a
        ? `${a.name} · Swim into the air pocket at ${a.spring}.`
        : "Rescue course cleared.",
    );
  }
  function garden(id) {
    const s = state();
    if (!guide.garden(s, id)) return;
    dismiss();
    hud.update(s);
    face();
    const b = guide.bloom;
    announce(
      !b.pin
        ? "Garden route cleared."
        : b.cargo
          ? `Relay · carry pollen to ${b.cargo.name}.`
          : `Pulse at ${b.pin.source.name} to wake ${b.pin.name}.`,
    );
  }
  function meet(slot) {
    const s = state();
    if (!guide.meet(s, slot)) return;
    dismiss();
    hud.update(s);
    face();
    announce(
      guide.buddy == null
        ? "Previous course restored."
        : `Meet Diver ${slot + 1}. Your route resumes when you meet.`,
    );
  }
  const drawChart = chart(
    guide,
    route,
    rescue,
    garden,
    meet,
    () => hud.leg,
    () => {
      dismiss();
      face();
      const leg = hud.leg;
      announce(
        leg?.hint || $("steer-tip").textContent || "Facing your marker.",
      );
    },
  );
  $("story-route").onclick = () => {
    const s = state();
    if (!guide.resumeStory(s)) return;
    dismiss();
    hud.update(s);
    face();
    announce(hud.leg?.detail || "Story route restored.");
  };
  function fox() {
    const s = state();
    if (!guide.escort(s)) return;
    dismiss();
    hud.update(s);
    face();
    announce(
      guide.fox.leader == null
        ? "Hold G or the compass. Pulse beside Nori to call her."
        : guide.fox.describe(s),
    );
  }
  $("fox-follow").onclick = fox;
  $("fox-stop").onclick = () => {
    const s = state();
    if (!s || !guide.fox.pinned) return;
    guide.fox.follow(false);
    dismiss();
    hud.update(s);
    face();
    announce(
      guide.fox.done
        ? "Nori is in Pocket Reef on shore."
        : "Left the route. Reopen Foxfire on this dive to resume.",
    );
  };
  function twins() {
    const s = state();
    if (!guide.link(s)) return;
    dismiss();
    hud.update(s);
    face();
    announce(
      guide.twins.open
        ? "Swim into the center of the arch."
        : "Hold the compass or G to swim. Pulse at each lantern.",
    );
  }
  $("twin-follow").onclick = twins;
  $("twin-stop").onclick = () => {
    const s = state();
    if (!s || !guide.twins.pinned) return;
    guide.twins.follow(false);
    dismiss();
    hud.update(s);
    face();
    announce("Course cleared. Lit lanterns stay on until you leave this dive.");
  };
  function openChart() {
    if (state()?.phase !== "dive" || piano.open) return;
    if (map.open) {
      dismiss();
      return;
    }
    if (book.showing) book.dismiss();
    input.clear();
    drawChart.open(state());
    map.showModal();
    map.querySelector(".sheets").scrollTop = 0;
    refresh(state());
  }
  $("log-map").onclick = openChart;
  map.onkeydown = (e) => {
    if (
      e.code === "KeyM" &&
      !e.repeat &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey
    ) {
      e.preventDefault();
      e.stopPropagation();
      dismiss();
    }
  };
  function slots(lit = -1) {
    const notes = song.sequence();
    $("phrase-slots").replaceChildren(
      ...notes.map((n, i) => {
        const dot = document.createElement("span");
        dot.className = i === lit ? "lit" : i < song.step ? "hit" : "";
        dot.textContent = help || i === lit || i < song.step ? n : "·";
        return dot;
      }),
    );
  }
  function preview() {
    stop();
    song.resetPhrase();
    playing = true;
    $("verse-number").textContent =
      `${song.wins ? "ENCORE" : "MOONWELL"} · ${song.verse + 1}/${song.sites.length}`;
    $("verse-title").textContent = song.sites[song.verse].name;
    $("phrase").textContent = "Watch the keys. Then play them back.";
    const notes = song.sequence();
    let i = 0;
    // Disabling a focused key sends focus to the document body. Keep number
    // shortcuts in the score when a player switches from tapping to typing.
    if (keys.includes(document.activeElement))
      $("verse-title").focus({ preventScroll: true });
    keys.forEach((key) => (key.disabled = true));
    function beat() {
      if (!piano.open) return;
      if (i === notes.length) {
        stop();
        slots();
        prompt();
        return;
      }
      const n = notes[i];
      sound.playCall([n]);
      slots(i);
      const key = keys[n - 1];
      key.classList.add("lit");
      timer = setTimeout(() => {
        key.classList.remove("lit");
        i++;
        timer = setTimeout(beat, 145);
      }, 425);
    }
    slots();
    timer = setTimeout(beat, 390);
  }
  function prompt() {
    $("phrase").textContent = help
      ? "Play: " + song.sequence().join(" · ")
      : "Your turn · tap the keys or press 1, 2, 3";
  }
  $("show-notes").onclick = () => {
    help = !help;
    $("show-notes").setAttribute("aria-pressed", String(help));
    $("show-notes").textContent = help ? "Hide notes" : "Show notes";
    if (!playing) {
      slots();
      prompt();
    }
  };
  $("repeat-call").onclick = preview;
  function press(n) {
    if (playing || !piano.open) return;
    const before = song.wins,
      result = song.answer(state(), n);
    if (result === "away") {
      dismiss();
      return;
    }
    sound.playCall([n]);
    slots();
    if (result === "miss")
      $("phrase").textContent =
        "Try that verse again." +
        (help ? " " + song.sequence().join(" · ") : "");
    if (result === "note") prompt();
    if (result === "verse") preview();
    if (result === "finish") {
      dismiss();
      reunion();
      sound.playCall([3, 2, 1, 3], 0.38);
      hud.update(state());
      announce(
        !before
          ? "Pip found his mother! The little moonwhale will swim with you now."
          : song.wins > before
            ? `Pip’s ${coats[song.coat].name} colors unlocked!`
            : "Two voices answer you from the deep.",
      );
    }
  }
  keys.forEach((key, i) => (key.onclick = () => press(i + 1)));
  piano.onkeydown = (e) => {
    if (/^[123]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (!e.repeat) press(Number(e.key));
    }
  };
  function sing() {
    if (!song.canPlay(state()) || guide.run) return;
    input.clear();
    // Face the singer, not the platform under the swimmer's feet.
    input.face(
      state().crew.find((p) => p.slot === state().you).pos,
      [0, -3.25, -25.35],
    );
    piano.showModal();
    preview();
    refresh(state());
  }
  function refresh(s) {
    if (s?.phase !== "dive") {
      endReunion();
      if (piano.open || map.open) dismiss();
      $("song-tease").textContent = song.wins
        ? "Encore · visit Pip’s family"
        : song.records.size
          ? `Continue · ${song.records.size}/3 calls`
          : "Follow the calls of a lost calf";
      return;
    }
    if ($("stage").hasAttribute("data-reunion") && !song.canPlay(s))
      endReunion();
    if (!map.open && !piano.open) return;
    const me = s.crew.find((p) => p.slot === s.you);
    if (piano.open && !song.canPlay(s)) {
      dismiss();
      return;
    }
    $(map.open ? "chart-air" : "song-air").textContent = `Air ${me.air}%`;
    if (map.open) {
      if (me.air < 25) {
        dismiss();
        return;
      }
      drawChart.redraw(s);
    }
  }
  return {
    openChart,
    fox,
    twins,
    refresh,
    sing,
    follow: () => route(song.next().id),
    get showing() {
      return map.open || piano.open;
    },
  };
}
