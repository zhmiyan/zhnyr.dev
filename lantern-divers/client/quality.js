// Change buffer resolution, never physics/input coordinates. Ignore suspended-tab gaps.
export function quality(initial) {
  let scale = initial,
    slow = 0;
  return {
    get scale() {
      return scale;
    },
    observe(ms) {
      if (ms > 2000) {
        slow = 0;
        return false;
      }
      slow = ms > 65 ? slow + (ms > 190 ? 3 : 1) : Math.max(0, slow - 1);
      if (slow < 12 || scale <= 0.65) return false;
      slow = 0;
      scale = Math.max(0.65, Math.round((scale - 0.2) * 100) / 100);
      return true;
    },
  };
}
