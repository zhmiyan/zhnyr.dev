// Optional field notes live on this device. Only a real crew beacon, received from
// the room, can make a discovery. No invented movement, pearls or save writes.
import { dist, lineOpen, airSource, atDock } from "./world.js";
import { darkroom, subjects, rare } from "./afterglow.js";
import { whalesong } from "./whalesong.js";
import { starfall, canSail } from "./starfall.js";
import { foxfire } from "./foxfire.js";
import { twinLights } from "./twins.js";
import { garden } from "./bloom.js";
import { nursery } from "./nets.js";
import { crossing } from "./crossing.js";
import { notebook } from "./notebook.js";
import { routeTo, bearingTarget } from "./navigation.js";
export const wildlife = [
  {
    id: "ray",
    name: "Starlace ray",
    at: [-3.8, -4.4, -0.9],
    hint: "West of the bell · 4 m",
    note: "Each gold spot is a window to a tiny colony of glowing plankton.",
  },
  {
    id: "jelly",
    name: "Chime medusa",
    at: [6.3, -9.5, -6],
    hint: "Above the keel vent · 10 m",
    note: "A glass bell without a clapper. It hums when the ferry crosses the bay.",
  },
  {
    id: "turtle",
    name: "Mossback turtle",
    at: [-7.6, -14, -13.8],
    hint: "West of the wreck · 14 m",
    note: "The garden on its shell is older than the oldest house on the pier.",
  },
];
// Starwake is an optional personal course, never a network leaderboard.
export const gates = [
  [0, -4, -1],
  [-6, -6, -5],
  [-7.6, -14, -13.8],
  [0, -15, -10],
  [5, -13.7, -5],
  [4, -5, 0],
  [0, -0.85, 6],
];
export const seconds = (ms) => (ms / 1000).toFixed(1) + " s";
const key = "lantern-divers/atlas-v1";
export function within(d, p) {
  return wildlife.find((a) => dist(a.at, p) <= 3.4 && lineOpen(d, p, a.at));
}
export function lantern(d, store, clock = () => performance.now()) {
  const song = whalesong(d, store);
  const film = darkroom(store);
  const nets = nursery(d, store);
  const bloom = garden(d, store);
  const twins = twinLights(d, store);
  const fox = foxfire(d, store);
  const sky = starfall(store);
  const ferry = crossing(d, store);
  let photo = null,
    airPin = false,
    buddy = null;
  const resetBearings = () => {
    airPin = false;
    buddy = null;
    twins.follow(false);
    fox.follow(false);
  };
  function partner(s) {
    return buddy === null ? null : s.crew.find((p) => p.slot === buddy);
  }
  let offset = 0;
  let room,
    lastEcho,
    lead = null,
    run = null,
    best = null;
  const found = new Set();
  const atlas = notebook(store, key, wildlife, found, (saved) => {
    best = Number.isFinite(saved.best) && saved.best > 0 ? saved.best : null;
  });
  function save() {
    atlas.save({ best });
  }
  function refresh() {
    ferry.refresh();
    sky.refresh();
    bloom.refresh();
    twins.refresh();
    fox.refresh();
    nets.refresh();
    film.refresh();
    atlas.refresh();
    song.refresh();
  }
  function observe(s) {
    const result = {};
    if (room !== s?.id) {
      // A suspended tab can miss the storage event. Read at admission before
      // handling a beacon or picking the next guided course, never per tick.
      if (s) refresh();
      ferry.pause();
      resetBearings();
      sky.close();
      bloom.reset();
      twins.reset();
      fox.reset();
      nets.resetDive();
      room = s?.id;
      photo = null;
      run = null;
      lead = null;
      lastEcho = null;
      song.plot(null);
      song.resetPhrase();
    }
    if (sky.openNow && !canSail(d, s)) {
      if (s?.mode === "crew" && s.phase === "dive" && s.quest && sky.moor())
        result.moored = true;
      else sky.close();
    }
    if (s?.phase !== "dive") {
      ferry.pause();
      return result;
    }
    const echo = s.beacon;
    if (echo && echo.until > s.now && lastEcho !== `${echo.by}:${echo.until}`) {
      lastEcho = `${echo.by}:${echo.until}`;
      result.echo = echo;
      const near = within(d, echo.at);
      if (!run) result.recording = song.record(echo.at);
      if (near && !found.has(near.id)) {
        found.add(near.id);
        save();
        result.discovery = near;
        if (lead === near) lead = null;
      } else if (
        echo.by === s.you &&
        !s.quest &&
        !lead &&
        !photo &&
        !ferry.active &&
        !nets.pin &&
        !bloom.pin &&
        !twins.pinned &&
        !fox.pinned &&
        !(s.mode === "crew" && fox.action(s)) &&
        !(s.mode === "crew" && bloom.action(s)) &&
        !run &&
        !song.pin &&
        !song.near(echo.at)
      ) {
        lead =
          wildlife
            .filter((a) => !found.has(a.id))
            .sort((a, b) => dist(echo.at, a.at) - dist(echo.at, b.at))[0] ||
          null;
      }
    }
    if (!run) bloom.observe(s, result);
    if (!run || s.mode === "crew") {
      twins.observe(s, result);
      fox.observe(s, result);
    }
    if (
      (result.seed || result.handoff != null) &&
      bloom.courier === s.you &&
      !lead &&
      !song.pin &&
      !nets.pin &&
      !photo &&
      !bloom.pin &&
      !twins.pinned &&
      !fox.pinned &&
      !ferry.active &&
      !sky.openNow
    )
      bloom.plot(bloom.cargo.id);
    ferry.tick(s, result);
    const me = s.crew.find((a) => a.slot === s.you);
    if (airPin && (me.air < 25 || airSource(d, me.pos))) airPin = false;
    if (buddy !== null) {
      const m = partner(s);
      if (!m || (dist(me.pos, m.pos) <= 3 && lineOpen(d, me.pos, m.pos))) {
        if (m) result.met = buddy;
        else result.departed = buddy;
        buddy = null;
      }
    }
    if (run) {
      offset = s.now - clock();
      if (me.warp !== run.warp) {
        run = null;
        result.cancelled = true;
      } else {
        if (run.started === null && dist(me.pos, run.origin) > 0.2)
          run.started = s.now;
        const at = gates[run.index];
        if (
          run.started !== null &&
          dist(me.pos, at) <= 1.75 &&
          lineOpen(d, me.pos, at)
        ) {
          result.gate = ++run.index;
          if (run.index === gates.length) {
            result.finish = Math.max(1, s.now - run.started);
            if (best === null || result.finish < best) {
              best = result.finish;
              result.record = true;
              save();
            }
            run = null;
          }
        }
      }
    }
    return result;
  }
  function start(s) {
    const me = s.crew.find((a) => a.slot === s.you);
    if (
      run ||
      s.mode !== "solo" ||
      !s.chapterDone ||
      s.quest ||
      !atDock(d, me.pos)
    )
      return false;
    lead = null;
    photo = null;
    song.plot(null);
    ferry.pause();
    nets.plot(null);
    bloom.reset();
    resetBearings();
    run = { index: 0, origin: me.pos, started: null, warp: me.warp };
    return true;
  }
  function target(s) {
    const me = s.crew.find((a) => a.slot === s.you),
      p = me.pos;
    if ((me.air < 25 || airPin) && !airSource(d, p)) {
      const options = [
        { name: "Surface", at: [p[0], -0.85, p[2]] },
        ...d.pockets,
      ];
      options.sort((a, b) => dist(a.at, p) - dist(b.at, p));
      const next =
        options.find((a) => lineOpen(d, p, a.at, 0.36)) || options[0];
      return {
        ...routeTo(d, p, { at: next.at, label: next.name }),
        air: true,
        urgent: me.air < 25,
      };
    }
    const friend = partner(s);
    if (friend)
      return {
        ...routeTo(d, p, { at: friend.pos, label: `Meet D${friend.slot + 1}` }),
        meet: friend.slot,
      };
    if (run)
      return routeTo(d, p, {
        at: gates[run.index],
        label: `Gate ${run.index + 1}/${gates.length}`,
      });
    if (ferry.active && !s.quest) {
      const lamp = ferry.current;
      return routeTo(
        d,
        p,
        lamp
          ? { at: lamp.at, label: lamp.name }
          : { at: d.dock, label: "Ferry bell" },
      );
    }
    if (fox.pinned && !s.quest) return fox.target(s, p);
    if (twins.pinned && !s.quest) return twins.target(s, p);
    if (bloom.pin && !s.quest) return bloom.target(s, p);
    if (nets.pin && !s.quest)
      return routeTo(d, p, { at: nets.pin.at, label: nets.pin.spring });
    if (photo && !s.quest)
      return routeTo(d, p, { at: photo.at, label: photo.name });
    if (song.pin && !s.quest)
      return routeTo(d, p, { at: song.pin.at, label: song.pin.name });
    if (lead && !s.quest)
      return routeTo(d, p, { at: lead.at, label: lead.name });
    return bearingTarget(d, s);
  }
  return {
    observe,
    refresh,
    get buddy() {
      return buddy;
    },
    meet(s, slot) {
      if (slot === null || slot === buddy) {
        buddy = null;
        return true;
      }
      if (
        s?.phase !== "dive" ||
        s.mode !== "crew" ||
        s.you === slot ||
        !s.crew.some((m) => m.slot === slot)
      )
        return false;
      buddy = slot;
      airPin = false;
      return true;
    },
    seekAir(s) {
      if (s?.phase !== "dive") return false;
      const m = s.crew.find((p) => p.slot === s.you);
      airPin = !!(m && m.air >= 25 && !airSource(d, m.pos) && !airPin);
      return airPin;
    },
    ferry,
    sky,
    // Clear only personal guidance. A shared request, cargo and any journal
    // entries stay put. Low air is recomputed from the next real snapshot.
    resumeStory(s) {
      if (s?.phase !== "dive" || run || ferry.active) return false;
      resetBearings();
      lead = photo = null;
      song.plot(null);
      nets.plot(null);
      bloom.plot(null);
      return true;
    },
    fox,
    escort(s) {
      if (
        s?.phase !== "dive" ||
        s.quest ||
        run ||
        ferry.active ||
        sky.openNow ||
        fox.done
      )
        return false;
      resetBearings();
      lead = photo = null;
      song.plot(null);
      nets.plot(null);
      bloom.plot(null);
      fox.follow(true);
      return true;
    },
    twins,
    link(s) {
      if (s?.phase !== "dive" || s.quest || run || ferry.active || sky.openNow)
        return false;
      resetBearings();
      lead = photo = null;
      song.plot(null);
      nets.plot(null);
      bloom.plot(null);
      twins.follow(true);
      return true;
    },
    castSkiff(s) {
      return !run && !ferry.active && canSail(d, s) && sky.open();
    },
    bloom,
    garden(s, id) {
      if (
        s?.phase !== "dive" ||
        s.quest ||
        run ||
        ferry.active ||
        !bloom.plot(id)
      )
        return false;
      if (id !== null) {
        photo = lead = null;
        song.plot(null);
        nets.plot(null);
        resetBearings();
      }
      return true;
    },
    nets,
    rescue(s, id) {
      if (
        s?.phase !== "dive" ||
        s.quest ||
        run ||
        ferry.active ||
        !nets.plot(id)
      )
        return false;
      if (id !== null) {
        resetBearings();
        bloom.plot(null);
        lead = null;
        photo = null;
        song.plot(null);
      }
      return true;
    },
    castOff(s) {
      if (run || !ferry.begin(s)) return false;
      resetBearings();
      bloom.plot(null);
      nets.plot(null);
      lead = null;
      photo = null;
      song.plot(null);
      return true;
    },
    song,
    elapsed() {
      return run?.started == null
        ? null
        : Math.max(0, clock() + offset - run.started);
    },
    found,
    start,
    target,
    cancel() {
      run = null;
    },
    get run() {
      return run;
    },
    get best() {
      return best;
    },
    get lead() {
      return lead;
    },
    film,
    get photo() {
      return photo;
    },
    photoCourse(id) {
      if (id === null) {
        photo = null;
        return true;
      }
      const item = subjects.find((a) => a.id === id);
      if (run || !item || (item === rare && !film.rareUnlocked)) return false;
      lead = null;
      song.plot(null);
      ferry.pause();
      nets.plot(null);
      resetBearings();
      bloom.plot(null);
      photo = item;
      return true;
    },
    sail(id) {
      if (run || !song.plot(id)) return false;
      if (id) {
        resetBearings();
        bloom.plot(null);
        ferry.pause();
        nets.plot(null);
      }
      photo = null;
      lead = null;
      return true;
    },
    track(id) {
      if (id) {
        resetBearings();
        bloom.plot(null);
        ferry.pause();
        nets.plot(null);
      }
      photo = null;
      song.plot(null);
      lead = wildlife.find((a) => a.id === id) || null;
    },
  };
}
