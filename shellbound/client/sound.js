let audio,
  enabled = false;
export function chime(notes = [523, 659, 784]) {
  if (!enabled) return;
  notes.forEach((freq, i) => {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime + i * 0.085;
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(audio.destination);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.055, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
    osc.start(t);
    osc.stop(t + 0.55);
  });
}
export function toggleSound() {
  audio ??= new AudioContext();
  audio.resume();
  enabled = !enabled;
  chime();
  return enabled;
}

// Incoming room snapshots may have changed only a neighbor's garden or seat.
export function boardChanged(key, previous, next) {
  if (!next) return false;
  const length = (b) => (key === 'oven' ? b.rows.length : b.path.length);
  return length(next) !== (previous?.id === next.id ? length(previous) : 0);
}
