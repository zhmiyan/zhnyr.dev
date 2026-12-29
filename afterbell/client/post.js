// Resolve carried mail against the rendered seat; the server owns all proximity checks.
export function postPose(s) {
  const m = s.post;
  if (!m || m.sent || s.phase !== "play") return null;
  const mine = m.slot === (s.you ?? 0);
  const state = m.slot === null ? "ready" : mine ? "carried" : "partner";
  const owner = mine ? s.p : s.peers?.find((a) => a.slot === m.slot)?.p;
  return { state, box: m.box, at: owner ?? m };
}
