import {
  pocket,
  residents,
  decorNames,
  lights,
  menu,
  visit,
  stamp,
  guestOf,
  supper,
} from "./shared/pocket.js";
import { aquarium } from "./aquarium.js";

const $ = (id) => document.getElementById(id),
  text = (id, line) => {
    $(id).textContent = line;
  },
  press = (button, on) => button.setAttribute("aria-pressed", String(on)),
  focus = (id) => $(id).focus({ preventScroll: true });
function icon(node, i, decor = false) {
  const fox = !decor && i === 12;
  node.classList.toggle("nori-icon", fox);
  node.classList.add("reef-icon");
  node.style.backgroundPosition = fox
    ? "0% 0%"
    : `${((i % 4) * 100) / 3}% ${(Math.floor(i / 4) * 100) / 3}%`;
}
function button(parent, key, id, name, action, pic) {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset[key] = id;
  b.onclick = action;
  if (pic !== undefined) {
    const img = document.createElement("span");
    img.setAttribute("aria-hidden", "true");
    icon(img, pic, key === "prop");
    b.append(img);
  }
  b.append(document.createTextNode(name));
  $(parent).append(b);
  return b;
}
export function pocketUI({ db, guide, sound, ashore }) {
  const reef = pocket(db, guide),
    meal = supper(reef),
    dlg = $("pocket"),
    stage = $("reef-tank"),
    sheet = $("reef-sheet");
  let pane = "friends",
    away = null,
    pet = 0,
    prop = 0,
    diners = [],
    active = false,
    roundId = 0;
  const view = () => away ?? reef.view;
  const note = (line) => text("reef-note", line);
  // A mobile keyboard, rotation or a two-line storage warning can shrink the
  // pane. Reveal only the chosen action, never scroll the harbor underneath.
  function reveal(b) {
    if (!b || !dlg.open || b.hidden) return;
    const tools = $("reef-tools"),
      r = b.getBoundingClientRect();
    const scroller = sheet.scrollHeight > sheet.clientHeight ? sheet : tools;
    const edge = Math.min(
      scroller.getBoundingClientRect().bottom,
      $("reef-status").offsetHeight
        ? $("reef-status").getBoundingClientRect().top
        : Infinity,
    );
    if (r.bottom > edge - 3)
      scroller.scrollTop += Math.ceil(r.bottom - edge + 8);
  }
  const reachOrder = () => {
    if (pane === "supper")
      reveal(
        meal.phase === "study"
          ? $("supper-ready")
          : meal.phase === "serve"
            ? foods[0]
            : $("supper-exit"),
      );
  };
  function markProp(i) {
    prop = i;
    props.forEach((b, j) => press(b, i === j));
  }
  const tank = aquarium(stage, {
    select: markProp,
    place: (i, x, y) => {
      if (pane !== "decor" || away) return;
      reef.place(i, x, y);
      draw();
      note(`${decorNames[i]} · ${reef.view.decor[i].join(" / ")}`);
      sound.cue("air");
    },
    call: () => {
      note("A little ripple brings everyone closer.");
      sound.unlock();
      sound.cue("air");
    },
    failed: () => {
      dlg.dataset.art = "error";
      text(
        "reef-prompt",
        "The artwork didn’t load. Close and reopen to retry.",
      );
    },
  });
  const pets = residents.map(({ name }, i) =>
    button(
      "reef-catalog",
      "pet",
      i,
      name,
      () => {
        pet = i;
        details();
        note("");
        reveal($("reef-toggle"));
      },
      i,
    ),
  );
  const props = decorNames.map((name, i) =>
    button(
      "reef-props",
      "prop",
      i,
      name,
      () => {
        markProp(i);
        draw();
        note(`Tap the sand to place ${name.toLowerCase()}.`);
      },
      12 + i,
    ),
  );
  const lamps = lights.map((name, i) =>
    button("reef-lights", "light", i, name, () => {
      if (reef.light(i)) {
        draw();
        sound.cue("echo");
        note(`${name} over the reef.`);
      } else note("Earn three stars at supper for Aurora.");
    }),
  );
  const guests = residents.map(({ name }, i) =>
    button(
      "reef-guests",
      "guest",
      i,
      name,
      () => {
        if (!away) return;
        const copy = guestOf(away, i, reef.owned);
        if (!copy) return;
        away = copy;
        draw();
        tank.heart(away.fish.length);
        sound.unlock();
        sound.cue("gate");
        note(`${name} is visiting. Copy the link to send it back.`);
      },
      i,
    ),
  );
  const foods = menu.map((name, i) =>
    button("reef-food", "food", i, `${i + 1} ${name}`, () => feed(i)),
  );
  const bounds = new ResizeObserver(reachOrder);
  bounds.observe(sheet);
  bounds.observe($("reef-tools"));
  function shore() {
    const n = reef.owned.length;
    text(
      "reef-tease",
      `${n} / ${residents.length} friends · Feed, decorate & visit`,
    );
  }
  function details() {
    const activeIds = reef.view.fish,
      owned = reef.owned;
    const here = activeIds.includes(pet),
      unlocked = owned.includes(pet),
      current = residents[pet];
    text(
      "reef-room",
      `✦ ${activeIds.length} / 6 swimming · ${owned.length} / ${residents.length} met`,
    );
    pets.forEach((b, i) => {
      const swimming = activeIds.includes(i),
        earned = owned.includes(i);
      b.dataset.earned = earned ? "yes" : "no";
      b.dataset.swimming = swimming ? "yes" : "no";
      b.setAttribute(
        "aria-label",
        `${residents[i].name}, ${swimming ? "swimming" : earned ? "resting" : "how to meet"}`,
      );
      press(b, i === pet);
    });
    const action = $("reef-toggle"),
      full = activeIds.length >= 6,
      only = activeIds.length === 1;
    const blocked = unlocked && (here ? only : full);
    if (blocked && document.activeElement === action)
      pets[pet].focus({ preventScroll: true });
    action.disabled = blocked;
    text("reef-name", current.name);
    text(
      "reef-hint",
      blocked
        ? here
          ? "Keep one friend swimming."
          : "Let another friend rest to free a place."
        : !unlocked || pet < 2
          ? current.hint
          : here
            ? "Swimming here. Resting friends can come back any time."
            : "Ready to join the reef.",
    );
    text(
      "reef-toggle",
      unlocked
        ? here
          ? "Let rest"
          : "Add to reef"
        : current.trip
          ? `Dive solo · ${current.trip === "solo" ? "Harbor" : ({ "twin-launch": "Twin Lights", "ghost-nets": "Ghost Nets" }[current.trip] ?? current.trip[0].toUpperCase() + current.trip.slice(1))}`
          : "Start supper",
    );
  }
  function sharePanel() {
    const v = view(),
      same = Boolean(away) && stamp(reef.kept) === stamp(away);
    $("reef-visit").hidden = !away;
    $("reef-send").hidden = !!away;
    $("reef-mine").hidden = !away;
    $("reef-pin").hidden = !away;
    $("reef-kept").hidden = !!away || !reef.kept;
    $("reef-link").value = location.origin + location.pathname + stamp(v);
    text(
      "reef-pin",
      same
        ? "Forget kept visit"
        : reef.kept
          ? "Replace kept visit"
          : "Keep this visit",
    );
    text(
      "reef-visitor",
      v.guest === null
        ? "Bring a guest"
        : `${residents[v.guest].name} is visiting`,
    );
    text(
      "reef-copy",
      away && v.guest !== null ? "Copy return link" : "Copy visit link",
    );
    const ids = reef.owned;
    guests.forEach((b, i) => {
      b.hidden = !ids.includes(i);
      press(b, i === v.guest);
    });
    $("reef-guests").classList.toggle("few", ids.length <= 3);
  }
  function draw() {
    const v = view(),
      edit = pane === "decor";
    text("reef-count", away ? "VISITING" : "MY LAGOON");
    text("reef-label", `${lights[v.light]}  /  ${away ? "Visit" : "Home"}`);
    if (dlg.dataset.art === "ready")
      text(
        "reef-prompt",
        edit
          ? "Drag on the sand · arrows to nudge"
          : pane === "supper"
            ? "Supper at the pier"
            : "Tap the water to call your friends",
      );
    const names = v.fish.map((i) => residents[i].name);
    if (v.guest !== null) names.push("visiting " + residents[v.guest].name);
    stage.setAttribute(
      "aria-label",
      names.join(", ") +
        ". " +
        (edit
          ? "Arrow keys move the piece. Enter places it."
          : "Enter or Space calls everyone."),
    );
    tank.set(v, edit ? prop : null);
    text(
      "reef-best",
      reef.wins
        ? `${"★".repeat(reef.best)}${"☆".repeat(3 - reef.best)} · ${reef.wins} served`
        : "Supper game",
    );
    if (pane === "friends") details();
    if (edit) {
      markProp(prop);
      lamps.forEach((b, i) => press(b, i === v.light));
      lamps[2].setAttribute("aria-disabled", String(reef.best < 3));
      $("reef-aurora").hidden = reef.best === 3;
      for (const [id, disabled] of [
        ["reef-undo", !reef.canUndo],
        ["reef-remove", !v.decor[prop]],
      ]) {
        if (disabled && document.activeElement === $(id))
          props[prop].focus({ preventScroll: true });
        $(id).disabled = disabled;
      }
    }
    if (pane === "share") sharePanel();
    $("reef-temp").hidden = !reef.temporary;
    shore();
  }
  function show(which) {
    if (away && which !== "share") return;
    focus("reef-close");
    pane = which;
    dlg.dataset.pane = pane;
    note("");
    $("reef-home").hidden = pane === "supper" || !!away;
    for (const b of dlg.querySelectorAll("[data-pane]"))
      press(b, b.dataset.pane === pane);
    for (const name of ["friends", "decor", "share", "supper"])
      $(name + "-pane").hidden = name !== pane;
    draw();
    sheet.scrollTop = 0;
    $("reef-tools").scrollTop = 0;
    if (!away && pane !== "supper") focus("reef-" + pane);
  }
  for (const b of dlg.querySelectorAll("button[data-pane]"))
    b.onclick = () => show(b.dataset.pane);
  $("reef-toggle").onclick = () => {
    const r = residents[pet];
    if (!reef.owned.includes(pet)) {
      if (!r.trip) return start();
      const trip = $(r.trip);
      if (ashore() && !trip.disabled) {
        close();
        trip.click();
      }
      return;
    }
    const ok = reef.toggle(pet);
    draw();
    if (ok) {
      const id = reef.view.fish.indexOf(pet);
      if (id !== -1) tank.heart(id);
      sound.cue("air");
      note(`${r.name} ${id === -1 ? "is resting." : "joined the reef!"}`);
    }
  };
  $("reef-remove").onclick = () => {
    reef.place(prop, null);
    draw();
    note("Put away. Select a piece to place it again.");
  };
  $("reef-undo").onclick = () => {
    note(
      reef.undo()
        ? "Last placement undone."
        : "The reef has changed in another tab.",
    );
    draw();
  };
  $("reef-link").onclick = (e) => e.target.select();
  $("reef-copy").onclick = async () => {
    const field = $("reef-link"),
      url = field.value;
    try {
      await navigator.clipboard.writeText(url);
      if (dlg.open && field.value === url)
        note("Link copied. Paste it into your chat.");
    } catch {
      if (dlg.open && pane === "share") {
        field.focus();
        field.select();
        note("Select Copy on the link, or press Ctrl/Cmd+C.");
      }
    }
  };
  $("reef-file").onclick = async () => {
    try {
      await tank.download();
      note("Postcard ready · 1600 × 1000");
    } catch {
      note("Couldn’t save the print. Check the artwork and retry.");
    }
  };
  $("reef-pin").onclick = () => {
    if (!away) return;
    const same = stamp(reef.kept) === stamp(away);
    reef.pin(same ? null : away);
    draw();
    note(
      same
        ? "Forgot the visit. Your own reef is unchanged."
        : "Visit kept. Find it in My reef → Share.",
    );
  };
  $("reef-kept").onclick = () => {
    if (reef.kept) {
      away = reef.kept;
      show("share");
      focus("reef-mine");
    }
  };
  function clearLink() {
    if (location.hash === "#pocket" || location.hash.startsWith("#reef="))
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
  }
  $("reef-mine").onclick = () => {
    clearLink();
    away = null;
    show("friends");
  };
  function order() {
    const done = meal.phase === "done",
      study = meal.phase === "study",
      diner = diners[meal.round - 1];
    focus("reef-close");
    text("supper-round", `Order ${meal.round} / 3  ·  ${meal.stars} ★`);
    icon($("reef-diner"), done ? 11 : diner);
    text(
      "supper-title",
      done
        ? `${meal.stars} / 3 stars · Supper served!`
        : `${residents[diner].name}’s order`,
    );
    text(
      "supper-tip",
      done
        ? "Miso the mer-kitten is in Friends. Add Miso to the reef!"
        : study
          ? "Read left to right. Hide the list, then tap the snacks in the same order."
          : "Repeat the order. Tap a snack or press 1, 2 or 3.",
    );
    const row = $("reef-order");
    row.replaceChildren();
    row.hidden = done;
    if (!done)
      meal.order.forEach((i, j) => {
        const slot = document.createElement("span");
        if (study || j < meal.pos) {
          slot.textContent = menu[i];
          slot.dataset.dish = i;
          if (!study) slot.setAttribute("aria-label", menu[i] + " served");
        } else slot.textContent = j === meal.pos ? "?" : "·";
        row.append(slot);
      });
    $("supper-ready").hidden = !study;
    $("supper-peek").hidden = $("reef-food").hidden = study || done;
    $("supper-replay").hidden = !done;
    text("supper-exit", done ? "Meet Miso" : "End supper");
    text(
      "supper-prize",
      done
        ? meal.stars === 3
          ? "Aurora unlocked! Find it in Decor."
          : "For Aurora, serve all three orders without a peek or a mistake."
        : "Finish to meet Miso. Each order served without peeking or a mistake earns a star.",
    );
    if (done || study) focus(done ? "supper-exit" : "supper-ready");
    else foods[0].focus({ preventScroll: true });
    $("reef-temp").hidden = !reef.temporary;
    if (done) {
      sheet.scrollTop = 0;
      $("reef-tools").scrollTop = 0;
    } else reachOrder();
  }
  function start() {
    sound.unlock();
    sound.cue("echo");
    const list = reef.view.fish;
    diners = [0, 1, 2].map((i) => list[i % list.length]);
    meal.start();
    show("supper");
    order();
  }
  function feed(id) {
    const n = meal.round - 1,
      res = meal.serve(id);
    if (!res) return;
    if (res !== "miss")
      tank.heart(res === "finish" ? -1 : reef.view.fish.indexOf(diners[n]));
    sound.cue(
      res === "miss"
        ? "air"
        : res === "finish"
          ? "bank"
          : res === "next"
            ? "gate"
            : "echo",
    );
    note(
      {
        miss: "Oops! Try this same order again.",
        next: "Clean plate! Here’s the next order.",
        bite: "Yum!",
        finish: "Everyone’s full.",
      }[res],
    );
    order();
    if (res === "bite") foods[id].focus({ preventScroll: true });
  }
  $("supper-start").onclick = $("supper-replay").onclick = start;
  $("supper-ready").onclick = () => {
    meal.ready();
    note("");
    order();
  };
  $("supper-peek").onclick = () => {
    meal.peek();
    note("Just this star skipped. Keep going!");
    order();
  };
  $("supper-exit").onclick = () => {
    if (meal.phase === "done") pet = 11;
    show("friends");
    pets[pet].focus();
    reveal($("reef-toggle"));
  };
  dlg.addEventListener("keydown", (e) => {
    if (
      pane !== "supper" ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.repeat ||
      !["1", "2", "3"].includes(e.key)
    )
      return;
    e.preventDefault();
    feed(Number(e.key) - 1);
  });
  async function open(code = "") {
    if (!ashore() || document.querySelector("dialog[open]:not(#pocket)"))
      return;
    const id = ++roundId;
    guide.refresh();
    reef.refresh();
    away = visit(code);
    active = true;
    if (!dlg.open) dlg.showModal();
    sound.play(true);
    dlg.dataset.art = "loading";
    text("reef-prompt", "Opening the lagoon…");
    show(away ? "share" : "friends");
    focus("reef-close");
    if (code && !away)
      note("Invalid or incomplete visit. This is your own reef.");
    if ((await tank.open()) && dlg.open && id === roundId) {
      dlg.dataset.art = "ready";
      draw();
    }
  }
  function close() {
    if (!active) return;
    active = false;
    ++roundId;
    if (dlg.open) dlg.close();
    tank.close();
    sound.play(false);
    away = null;
    clearLink();
    shore();
    if (ashore()) focus("reef-open");
  }
  $("reef-open").onclick = () => {
    sound.unlock();
    open();
  };
  $("reef-close").onclick = close;
  dlg.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  dlg.addEventListener("close", () => {
    if (!dlg.open) close();
  });
  function arrival() {
    if (location.hash === "#pocket") open();
    else if (location.hash.startsWith("#reef=")) open(location.hash);
    else if (active) close();
  }
  window.addEventListener("hashchange", arrival);
  function refresh() {
    reef.refresh();
    if (dlg.open) draw();
    else shore();
  }
  return {
    arrival,
    refresh,
    observe(s) {
      if (!s) refresh();
      else if (s.phase === "dive") reef.observe(s);
    },
  };
}
