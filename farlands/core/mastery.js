export function level(skill, total = 0) {
  let level = 1,
    need = skill.first,
    points = total;
  while (points >= need && level < skill.cap) {
    points -= need;
    level++;
    need += skill.increment;
  }
  return { level, points: Math.min(points, need), need, max: level === skill.cap };
}
