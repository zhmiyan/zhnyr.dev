import { letters, postage } from "../game/post.js";
import { lines } from "../game/station.js";
import { portrait } from "./passenger.js";
import { postPose } from "./post.js";
const $ = (id) => document.getElementById(id);
function text(root, tag, content) {
  const el = document.createElement(tag);
  el.textContent = content;
  root.append(el);
  return el;
}
function postcard(el, id, open) {
  const { name, stray } = lines[id],
    letter = letters[id];
  el.replaceChildren();
  el.classList.toggle("sealed", !open);
  const mail = text(el, "div", "");
  mail.className = "stationery";
  const stamp = document.createElement("img");
  stamp.alt = "";
  stamp.src = portrait(stray);
  stamp.width = 52;
  stamp.height = 52;
  mail.append(stamp);
  text(mail, "small", `MIDNIGHT POST  /  ${name}`);
  text(mail, "strong", open ? letter.title : `Sealed · ${stray.name}`);
  text(
    mail,
    "p",
    open
      ? letter.body
      : "After bell one, walk through the blue letter. Take it to the striped box before the tram is called. Board to keep this card.",
  );
  text(
    mail,
    "em",
    open ? `With love, ${stray.name}` : "Optional · Any keeper can deliver",
  );
}
export function mountPost(book, pick) {
  let selected;
  const list = $("letter-list");
  return function refresh(crew) {
    const ids = Object.keys(letters),
      saved = ids.filter((id) => book.read(id, crew).stamps.includes("post"));
    $("mail-count").textContent =
      `${crew ? "Crew" : "Solo"} mail · ${saved.length}/${ids.length} delivered`;
    list.replaceChildren();
    function show(id) {
      selected = id;
      for (const b of list.children)
        b.setAttribute("aria-pressed", String(b.dataset.mail === id));
      postcard($("letter-view"), id, saved.includes(id));
      $("mail-go").textContent = `Pick ${lines[id].name}`;
      $("mail-go").onclick = () => pick(id);
    }
    for (const id of ids) {
      const got = saved.includes(id),
        cat = lines[id].stray.name;
      const b = text(list, "button", "");
      b.dataset.mail = id;
      b.classList.toggle("delivered", got);
      b.setAttribute(
        "aria-label",
        `${cat} · ${lines[id].name} · ${got ? "Delivered" : "Sealed"}`,
      );
      text(b, "i", got ? "✓" : "");
      text(b, "span", cat);
      b.onclick = () => show(id);
    }
    show(selected ?? saved[0] ?? ids[0]);
  };
}
export function mailReceipt(s, mode) {
  const posted = s?.post?.sent,
    visible = mode === "won" && posted;
  const envelope = $("post-letter");
  envelope.open = false;
  envelope.hidden = !visible;
  if (visible) {
    $("read-post").textContent =
      `Read ${lines[s.line].stray.name}’s letter · +${s.post.points} pts`;
    postcard($("post-preview"), s.line, true);
  }
  const hint = $("post-hint");
  hint.hidden =
    !s?.post ||
    !["paused", "choice", "shop"].includes(mode) ||
    (mode === "shop" && !posted);
  if (!hint.hidden)
    hint.textContent = posted
      ? `Mail sent · +${postage} fares · Board to keep it.`
      : "Optional: take the blue letter to the striped box. A hit drops it.";
}
export function mailHUD(s, view, pin, set) {
  const pose = postPose(s),
    m = s.post;
  const sent = !!m?.sent && s.phase === "play";
  const status = sent ? "sent" : (pose?.state ?? "off");
  if ($("marks").dataset.mail !== status) $("marks").dataset.mail = status;
  $("mail-marker").hidden = status !== "ready";
  const box = !!pose || (sent && s.clock - m.at < 2.1);
  $("box-marker").hidden = !box;
  if (!box) return;
  const at = (point) => view.project(point.x, point.z, 1.8);
  const dir = pin("box-marker", at(m.box));
  if (status === "ready")
    set("mail-marker", pin("mail-marker", at(m)) + "✉ Letter");
  set(
    "box-marker",
    dir +
      (sent
        ? `✓ Sent +${postage}`
        : status === "partner"
          ? `K${m.slot} → Post`
          : status === "carried"
            ? "▼ Post here"
            : "Postbox"),
  );
}
