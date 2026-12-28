import { text, show } from "./hud.js";
const $ = (id) => document.getElementById(id);
function button(parent, label) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  $(parent).append(b);
  return b;
}
const colors = [
  "#ffbd69",
  "#8fe9cf",
  "#ff97a9",
  "#a9cfff",
  "#d5afff",
  "#f4e386",
];
// Persistent buttons: a new air reading must never eat a tap or move focus.
export function rescueLayer(nets, route) {
  const pins = nets.sites.map((a, i) => {
    const b = button("net-routes", ""),
      stamp = document.createElement("b"),
      tag = document.createElement("small");
    b.dataset.net = a.id;
    b.onclick = () => route(a.id);
    stamp.textContent = String.fromCharCode(65 + i);
    stamp.style.backgroundColor = a.color;
    b.append(stamp, `${a.name} · ${a.spring}`, tag);
    const friend = button("ray-buddies", a.name);
    friend.dataset.buddy = a.id;
    return { a, b, tag, friend };
  });
  const off = button("ray-buddies", "Off");
  off.dataset.buddy = "off";
  function refreshBuddies() {
    show("ray-friends", nets.freed.size > 0);
    for (const { friend, a } of pins) {
      friend.hidden = !nets.freed.has(a.id);
      friend.setAttribute("aria-pressed", String(nets.buddy === a));
    }
    off.setAttribute("aria-pressed", String(!nets.buddy));
    text(
      "net-bonus",
      nets.perfect
        ? "All three at par · gold wing tips unlocked."
        : "Free each ray at par to earn gold wing tips. Retry any net.",
    );
  }
  for (const { a, friend } of pins)
    friend.onclick = () => {
      nets.wear(a.id);
      refreshBuddies();
    };
  off.onclick = () => {
    nets.wear(null);
    refreshBuddies();
  };
  $("cancel-net").onclick = () => route(null);
  return {
    pins,
    update(blocked) {
      text("net-count", `${nets.freed.size}/${pins.length} RAYS FREE`);
      text(
        "net-info",
        blocked
          ? "Finish your request or pause your route first."
          : nets.next()
            ? "Dive to an air pocket. Match the floats to free a trapped ray."
            : "All three rays are safe. Practise on the empty nets for a better score.",
      );
      for (const { a, b, tag } of pins) {
        b.disabled = blocked;
        b.setAttribute("aria-pressed", String(nets.pin === a));
        const val =
          nets.pin === a
            ? "Pinned"
            : nets.best.has(a.id)
              ? `${nets.best.get(a.id)}/${a.par}${nets.best.get(a.id) === a.par ? " ★" : ""}`
              : `${Math.abs(a.at[1])} m`;
        if (tag.textContent !== val) tag.textContent = val;
      }
      show("cancel-net", !!nets.pin);
      refreshBuddies();
    },
  };
}
export function netUI({ guide, input, hud, state, sound, face, announce }) {
  const nets = guide.nets,
    desk = $("net-desk"),
    floats = $("net-floats"),
    lines = $("net-lines");
  let board = null,
    pick = -1,
    advice = [],
    buttons = [],
    drag = null,
    suppressClick = false;
  function highlight() {
    buttons.forEach((btn, i) => {
      btn.setAttribute("aria-pressed", String(pick === i));
      btn.classList.toggle("hinted", advice.includes(i));
      const rope = lines.children[i];
      rope.classList.toggle("hot", i === pick || advice.includes(i));
    });
  }
  function status() {
    const s = state();
    if (!board || !s) return;
    const me = s.crew.find((p) => p.slot === s.you);
    text("net-air", `Air ${me.air}%`);
    const available = nets.canPull(s);
    if (!available && document.activeElement === $("crew-pull"))
      buttons[0]?.focus({ preventScroll: true });
    show("crew-pull", available);
  }
  function draw(message) {
    const order = board.order,
      step = 600 / order.length;
    for (const [i, n] of order.entries()) {
      const b = buttons[i];
      b.textContent = String(n + 1);
      b.dataset.end = String(n + 1);
      b.style.setProperty("--strand", colors[n]);
      b.setAttribute("aria-label", `Position ${i + 1}, rope ${n + 1}`);
      const rope = lines.children[i];
      rope.setAttribute("d", `M${(n + 0.5) * step} 0 L${(i + 0.5) * step} 200`);
      rope.setAttribute("stroke", colors[n]);
      b.classList.toggle("straight", n === i);
    }
    const solved = board.crossings === 0;
    text(
      "net-counts",
      `${board.crossings} crossed pairs · ${board.moves} moves · Par ${board.par}`,
    );
    text(
      "net-tell",
      solved
        ? board.moves === board.par
          ? "Perfect weave! No extra moves."
          : "Lines clear!"
        : message || "You can breathe here. Take your time.",
    );
    // Browsers drop focus to BODY when disabling the just-clicked button.
    // Rescue keyboard input before the last undo/reset hides its own target.
    if (
      (!board.moves &&
        ["net-undo", "net-reset"].includes(document.activeElement.id)) ||
      (!solved && document.activeElement === $("free-ray"))
    )
      buttons[0].focus({ preventScroll: true });
    $("net-undo").disabled = $("net-reset").disabled = board.moves === 0;
    $("net-hint").disabled = solved;
    show("free-ray", solved);
    text(
      "free-ray",
      nets.freed.has(board.site.id)
        ? "Finish practice"
        : `Free ${board.site.name}`,
    );
    desk.classList.toggle("solved", solved);
    highlight();
    status();
    if (solved) $("free-ray").focus({ preventScroll: true });
  }
  function swap(i, j) {
    if (!board || !board.swap(i, j)) return;
    pick = -1;
    advice = [];
    sound.cue(board.crossings ? "gate" : "discovery");
    draw();
  }
  function choose(i) {
    if (!board || i < 0 || i >= buttons.length) return;
    if (pick >= 0 && pick !== i) {
      swap(pick, i);
      return;
    }
    pick = pick === i ? -1 : i;
    advice = [];
    highlight();
    text(
      "net-tell",
      pick < 0
        ? "Select any bottom float."
        : `Rope ${board.order[i] + 1} selected. Choose a second float.`,
    );
  }
  // Capture a drag on its original button. Ignore only that gesture's follow-up
  // click; ordinary taps, keyboard activation and assistive clicks still work.
  floats.onpointerdown = (e) => {
    const b = e.target.closest("button");
    if (!b || !e.isPrimary || e.button !== 0) return;
    suppressClick = false;
    drag = { id: e.pointerId, i: buttons.indexOf(b) };
    b.setPointerCapture(e.pointerId);
  };
  floats.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    const { i } = drag;
    drag = null;
    const b = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("button");
    const j = buttons.indexOf(b);
    suppressClick = i !== j;
    if (j >= 0 && i !== j) swap(i, j);
  };
  floats.onpointercancel = (e) => {
    if (e.pointerId === drag?.id) drag = null;
  };
  floats.onclick = (e) => {
    if (suppressClick && e.detail) {
      suppressClick = false;
      return;
    }
    choose(buttons.indexOf(e.target.closest("button")));
  };
  desk.addEventListener("keydown", (e) => {
    if (!board || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (/^[1-6]$/.test(e.key)) {
      e.preventDefault();
      choose(Number(e.key) - 1);
    }
  });
  $("net-hint").onclick = () => {
    if (!board?.crossings) return;
    pick = -1;
    advice = board.hint();
    highlight();
    text(
      "net-tell",
      `Try positions ${advice[0] + 1} and ${advice[1] + 1} from the left.`,
    );
  };
  $("net-undo").onclick = () => {
    if (board?.undo()) {
      pick = -1;
      advice = [];
      draw("Last swap undone.");
    }
  };
  $("net-reset").onclick = () => {
    if (board) {
      board.reset();
      pick = -1;
      advice = [];
      draw("Lines reset.");
    }
  };
  $("crew-pull").onclick = () => {
    if (nets.pull(state())) {
      pick = -1;
      advice = [];
      draw("A crewmate straightened a line!");
    }
  };
  function close() {
    drag = null;
    board = null;
    if (desk.open) desk.close();
    if (state()?.phase === "dive") $("stage").focus({ preventScroll: true });
  }
  $("net-exit").onclick = close;
  desk.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  $("free-ray").onclick = () => {
    const s = state();
    if (!board || !nets.reachable(s)) return;
    const replay = nets.freed.has(board.site.id),
      site = nets.keep(s);
    if (!site) return;
    close();
    sound.cue("bank");
    const next = nets.next();
    if (next) guide.rescue(s, next.id);
    hud.update(s);
    const line = replay
      ? `Practice complete · best ${nets.best.get(site.id)} moves.`
      : `${site.name} is free! ${site.note}`;
    announce(
      line + (next ? ` Next: ${next.spring}.` : " Choose a companion in Map."),
    );
  };
  function open() {
    const game = nets.open(state());
    if (!game || desk.open) return;
    board = game;
    input.clear();
    pick = -1;
    advice = [];
    suppressClick = false;
    text("net-place", `GHOST NETS / ${board.site.spring}`);
    text(
      "net-title",
      nets.freed.has(board.site.id)
        ? `${board.site.name} · Practice`
        : `Rescue ${board.site.name}`,
    );
    const anchors = $("net-anchors");
    anchors.replaceChildren();
    floats.replaceChildren();
    lines.replaceChildren();
    desk.style.setProperty("--ends", board.order.length);
    buttons = board.order.map((_, i) => {
      const cap = document.createElement("span");
      cap.textContent = i + 1;
      cap.style.setProperty("--strand", colors[i]);
      anchors.append(cap);
      const rope = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path",
      );
      rope.setAttribute("vector-effect", "non-scaling-stroke");
      lines.append(rope);
      const b = button("net-floats", "");
      b.dataset.float = i + 1;
      return b;
    });
    desk.showModal();
    draw();
    desk.scrollTop = 0;
  }
  function refresh(s) {
    if (board) {
      if (!nets.reachable(s) || nets.pin !== board.site) close();
      else status();
    }
    if (!s)
      text(
        "net-tease",
        nets.freed.size
          ? `${nets.freed.size}/${nets.sites.length} rays free${nets.perfect ? " · gold wings" : nets.next() ? " · continue" : " · try for par"}`
          : "Untangle lines and rescue kite rays",
      );
  }
  function follow() {
    const a =
      nets.next() ||
      nets.sites.find((x) => nets.best.get(x.id) !== x.par) ||
      nets.sites[0];
    if (!a || !guide.rescue(state(), a.id)) return;
    hud.update(state());
    face();
    announce(
      `${a.name} · Swim into the bubbles at ${a.spring} to open the net.`,
    );
  }
  return {
    open,
    refresh,
    follow,
    get showing() {
      return desk.open;
    },
  };
}
