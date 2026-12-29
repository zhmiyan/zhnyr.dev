import { destination } from "../game/express.js";
import { lines } from "../game/station.js";
import { jobs, knownJob, actions } from "../game/club.js";
// Rescue stamps still live in the original pass. Guests can earn a trail without acquiring the host’s cats.
export function clubBook(storage, read) {
  const memory = new Map(),
    temporary = new Set();
  const key = (id, crew) => `afterbell:${crew ? "crew:" : ""}club:${id}`;
  const choice = "afterbell:trail";
  function get(k) {
    if (!temporary.has(k))
      try {
        return (storage ?? localStorage).getItem(k);
      } catch {}
    return memory.get(k);
  }
  function put(k, v) {
    memory.set(k, v);
    try {
      (storage ?? localStorage).setItem(k, v);
      temporary.delete(k);
    } catch {
      temporary.add(k);
    }
  }
  const badge = (id, crew = false) =>
    knownJob(id) && get(key(id, crew)) === "1";
  const invited = (id) =>
    knownJob(id) &&
    [false, true].some((crew) => read(id, crew).stamps.includes("rescue"));
  const unlocked = (id) => badge(id) || badge(id, true);
  function trail(id) {
    if (id === "" || unlocked(id)) put(choice, id);
    const selected = get(choice);
    return unlocked(selected) ? selected : "";
  }
  function record(s) {
    const id = s.job?.id;
    if (
      s.phase === "won" &&
      !s.trip &&
      knownJob(id) &&
      jobs[id].line === s.line &&
      s.job.marks.length === jobs[id].clues.length
    )
      put(key(id, !!s.you), "1");
  }
  return { badge, invited, unlocked, trail, record };
}

export function invitation(book, id, crew) {
  const job = jobs[id];
  return {
    ready: book.invited(id),
    count: Object.keys(jobs).filter((k) => book.badge(k, crew)).length,
    route: job.clues.map((c) => actions[c.action]).join(" → "),
  };
}
const ink = (id) => "#" + jobs[id].color.toString(16).padStart(6, "0");
function wear($, key, book, id) {
  const button = $(key),
    j = jobs[id];
  button.hidden = !book.unlocked(id);
  function refresh() {
    const current = book.trail() === id;
    button.textContent = `${current ? "Remove" : "Wear"} ${j.trail}`;
    button.setAttribute("aria-pressed", String(current));
    button.style.setProperty("--paw", ink(id));
  }
  button.onclick = () => {
    book.trail(book.trail() === id ? "" : id);
    refresh();
  };
  refresh();
}
export function showInvite($, book, id, crew, take) {
  const j = jobs[id];
  $("club-ticket").hidden = !j;
  if (!j) return;
  const pet = lines[id].stray,
    { ready, route, count } = invitation(book, id, crew);
  const done = book.badge(id, crew);
  $("club-count").textContent =
    `${crew ? "Crew" : "Solo"} · ${count}/${Object.keys(jobs).length} jobs`;
  $("club-title").textContent =
    `${done ? "✓ " : ""}${j.title} · ${lines[j.line].name}`;
  $("club-note").textContent = ready
    ? `${pet.name}: “${j.request}”`
    : `Rescue ${pet.name} in solo or crew to lead this job.`;
  $("club-route").textContent = ready
    ? `${route} · Board for ${j.trail} prints`
    : `Reward: ${j.trail} paw prints`;
  $("club-go").hidden = !ready;
  $("club-go").textContent = `${done ? "Replay" : "Go"} with ${pet.name}`;
  $("club-go").onclick = () => {
    if (book.invited(id)) take(j.line, id);
  };
  wear($, "club-wear", book, id);
}
export function jobReceipt($, s, mode, book, select) {
  const won = mode === "won",
    id = s?.job?.id;
  $("club-receipt").hidden = !(won && id);
  $("club-next").hidden = !(
    won &&
    s.rescue?.safe &&
    !s.you &&
    !s.run &&
    (!s.trip || !destination(s))
  );
  if (!won) return;
  if (!$("club-next").hidden) {
    const b = $("club-next");
    b.textContent = `Take ${lines[s.line].stray.name}’s job`;
    b.onclick = () => select(s.line);
  }
  if (!id) return;
  const j = jobs[id],
    marks = s.job.marks,
    finished = marks.length === j.clues.length;
  $("club-result").textContent =
    `${j.title} · ${marks.length}/${j.clues.length}`;
  $("club-thanks").textContent = finished
    ? `${lines[id].stray.name}: “${j.thanks}”`
    : "Follow all three clues before ringing the last bell to earn the trail.";
  wear($, "club-equip", book, id);
  if (!finished) $("club-equip").hidden = true;
}
