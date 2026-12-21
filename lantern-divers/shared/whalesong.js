import { instruments as sites, well, coats } from "../content/soundings.js";
import { dist, lineOpen, airSource } from "./world.js";
const key = "lantern-divers/whalesong-v1";
export function whalesong(d, store) {
  let saved;
  try {
    saved = JSON.parse(store.getItem(key));
  } catch {}
  const records = new Set(
    sites
      .filter((a) => Array.isArray(saved?.ids) && saved.ids.includes(a.id))
      .map((a) => a.id),
  );
  const complete = () => records.size === sites.length;
  const progress = (value, max) =>
    complete() && Number.isInteger(value) && value >= 0 && value <= max
      ? value
      : 0;
  let wins = progress(saved?.wins, coats.length),
    verse = progress(saved?.verse, sites.length - 1),
    step = 0;
  let coat =
    Number.isInteger(saved?.coat) && saved.coat >= 0 && saved.coat < wins
      ? saved.coat
      : -1;
  function save() {
    try {
      store.setItem(
        key,
        JSON.stringify({ ids: [...records], verse, wins, coat }),
      );
    } catch {}
  }
  function dress(i) {
    if (!Number.isInteger(i) || i < -1 || i >= wins) return false;
    coat = i;
    save();
    return true;
  }
  let pin = null;
  const next = () => sites.find((a) => !records.has(a.id)) || well;
  function plot(id) {
    if (id === null) {
      pin = null;
      return true;
    }
    const site =
      sites.find((a) => a.id === id) ||
      (id === well.id && records.size === sites.length ? well : null);
    if (!site) return false;
    pin = site;
    return true;
  }
  const close = (at, site) =>
    dist(at, site.at) <= 3 && lineOpen(d, at, site.at);
  const near = (at) => sites.find((a) => close(at, a));
  function record(at) {
    const site = near(at);
    if (!site) return;
    // A veteran can sound an old call for a new crew. Keep the course moving
    // without saving or awarding the same recording twice.
    const fresh = !records.has(site.id);
    if (fresh) records.add(site.id);
    if (pin === site) pin = next();
    if (fresh) {
      save();
      return site;
    }
  }
  // The last song is personal. Never let a crew beacon, a recall, or an old
  // half-entered phrase win a companion. Save completed verses, not presses.
  function canPlay(s) {
    if (!complete() || s?.phase !== "dive" || s.quest) return false;
    const me = s.crew.find((p) => p.slot === s.you);
    return (
      !!me && me.air >= 25 && !!airSource(d, me.pos) && close(me.pos, well)
    );
  }
  function sequence() {
    const { call } = sites[verse];
    if (!wins) return call;
    // Encores invert or transpose the original motifs, then extend the coda.
    const tune = call.map((n) => (wins === 1 ? 4 - n : (n % 3) + 1));
    return tune.concat([3 - verse, 1 + verse].slice(0, wins));
  }
  function answer(s, n) {
    if (!canPlay(s)) {
      step = 0;
      return "away";
    }
    const notes = sequence();
    if (n !== notes[step]) {
      step = 0;
      return "miss";
    }
    if (++step < notes.length) return "note";
    step = 0;
    if (++verse < sites.length) {
      save();
      return "verse";
    }
    verse = 0;
    pin = null;
    if (wins < coats.length) {
      coat = wins;
      wins++;
    }
    save();
    return "finish";
  }
  return {
    sites,
    well,
    records,
    near,
    record,
    next,
    plot,
    canPlay,
    sequence,
    answer,
    dress,
    resetPhrase() {
      step = 0;
    },
    get pin() {
      return pin;
    },
    get step() {
      return step;
    },
    get verse() {
      return verse;
    },
    get coat() {
      return coat;
    },
    get wins() {
      return wins;
    },
  };
}
