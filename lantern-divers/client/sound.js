// A quiet, generated underwater bed. No samples, autoplay or work in the lobby.
export function soundscape(...buttons) {
  const key = "lantern-divers/sound";
  let ctx,
    master,
    bed,
    active = false,
    on = true;
  try {
    on = localStorage.getItem(key) !== "off";
  } catch {}
  function sync() {
    for (const button of buttons) {
      button.textContent = on ? "Sound on" : "Sound off";
      button.setAttribute("aria-pressed", String(on));
    }
    if (!ctx) return;
    if (on && active && !document.hidden) {
      ctx.resume().catch(() => {});
      master.gain.setTargetAtTime(0.35, ctx.currentTime, 0.12);
    } else ctx.suspend().catch(() => {});
  }
  function unlock() {
    if (ctx || !on || !window.AudioContext) return;
    try {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      bed = ctx.createBiquadFilter();
      bed.type = "lowpass";
      bed.frequency.value = 340;
      bed.connect(master);
      const surf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
        samples = surf.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = (Math.random() - 0.5) * 0.28;
      const water = ctx.createBufferSource();
      water.buffer = surf;
      water.loop = true;
      water.connect(bed);
      water.start();
      for (const f of [110, 164.81, 220.23]) {
        const hum = ctx.createOscillator(),
          gain = ctx.createGain();
        hum.frequency.value = f;
        gain.gain.value = 0.021;
        hum.connect(gain).connect(bed);
        hum.start();
      }
      sync();
    } catch {
      ctx = null;
      on = false;
      sync();
    }
  }
  // A bowed two-part voice. Each sung note bends up toward its pitch.
  function playCall(notes, gap = 0.26) {
    if (!on || !ctx || !active || document.hidden) return;
    notes.forEach((note, i) => {
      const pitch = [220, 329.63, 440][note - 1];
      const at = ctx.currentTime + gap * i;
      for (const ratio of [1, 2.005]) {
        const osc = ctx.createOscillator(),
          env = ctx.createGain();
        osc.frequency.setValueAtTime(pitch * ratio * 0.89, at);
        osc.frequency.exponentialRampToValueAtTime(pitch * ratio, at + 0.09);
        env.gain.setValueAtTime(0.0001, at);
        env.gain.exponentialRampToValueAtTime(
          ratio === 1 ? 0.26 : 0.054,
          at + 0.062,
        );
        env.gain.exponentialRampToValueAtTime(0.0001, at + 0.95);
        osc.connect(env).connect(master);
        osc.start(at);
        osc.stop(at + 1);
      }
    });
  }
  function cue(name) {
    if (!on || !ctx || !active || document.hidden) return;
    const notes = {
      launch: [220, 329.63, 440],
      echo: [880, 440],
      discovery: [523, 659, 784, 1047],
      cargo: [392, 523, 659],
      bank: [330, 494, 659, 784, 988],
      lens: [440, 554, 880],
      warning: [165, 165],
      gate: [659, 988],
      air: [294, 392],
      rescue: [247, 196, 147],
      shutter: [1568, 784],
      afterglow: [523, 784, 988, 1175, 1568],
    }[name];
    notes?.forEach((hz, index) => {
      const t = ctx.currentTime + index * 0.115,
        osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.023);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.17);
      osc.connect(gain).connect(master);
      osc.start(t);
      osc.stop(t + 1.18);
    });
  }
  for (const b of buttons)
    b.onclick = () => {
      on = !on;
      try {
        localStorage.setItem(key, on ? "on" : "off");
      } catch {}
      if (active) unlock();
      sync();
      if (on) cue("air");
    };
  document.addEventListener("visibilitychange", sync);
  sync();
  return {
    unlock,
    cue,
    playCall,
    play(value) {
      if (active !== value) {
        active = value;
        sync();
      }
    },
    depth(y) {
      if (bed)
        bed.frequency.setTargetAtTime(
          Math.max(145, 510 + y * 21),
          ctx.currentTime,
          0.3,
        );
    },
  };
}
