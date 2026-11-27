// Additive quest IDs survive content updates. Reject newer save formats rather than resetting them.
export const fresh = () => ({ v: 1, pearls: 0, lens: 1, completed: [] });
export function checkProfile(p) {
  if (
    p?.v !== 1 ||
    !Number.isSafeInteger(p.pearls) ||
    p.pearls < 0 ||
    !Number.isSafeInteger(p.lens) ||
    p.lens < 1 ||
    !Array.isArray(p.completed) ||
    p.completed.length > 5000 ||
    p.completed.some((id) => typeof id !== "string" || id.length > 90) ||
    new Set(p.completed).size !== p.completed.length
  )
    throw Error("Unsupported or invalid journal");
  return p;
}
export function reward(p, q) {
  if (p.completed.includes(q.id)) return p;
  return {
    ...p,
    pearls: p.pearls + q.reward,
    completed: [...p.completed, q.id],
  };
}
export function upgrade(p, d) {
  const l = d.lenses.find((l) => l.level === p.lens + 1);
  if (!l || p.pearls < l.cost) return null;
  return { ...p, lens: l.level, pearls: p.pearls - l.cost };
}
export function nextRequest(d, profiles) {
  return (
    d.requests.find((q) =>
      profiles.some(
        (p) =>
          !p.completed.includes(q.id) &&
          (!q.after || p.completed.includes(q.after)),
      ),
    ) || null
  );
}
