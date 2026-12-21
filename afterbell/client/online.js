// Connect only after a deliberate Create/Join. Solo never depends on the depot.
import { protocol } from "../game/protocol.js";
export function online({ room, frame, notice, end }) {
  let socket = null,
    pending = false,
    lastSend = 0,
    pulse = false,
    strike = false,
    cast = false,
    previous = null,
    received = 0;
  function send(msg) {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }
  function disconnect() {
    const old = socket;
    socket = null;
    pending = false;
    previous = null;
    pulse = cast = strike = false;
    if (old && old.readyState < 2) old.close();
  }
  function connect(intent) {
    if (pending || socket) return;
    pending = true;
    const u = new URL("socket", document.baseURI);
    u.protocol = u.protocol === "https:" ? "wss:" : "ws:";
    const c = new WebSocket(u);
    socket = c;
    const timer = setTimeout(() => {
      if (c === socket && pending) {
        disconnect();
        end("No response from the depot. Solo is still available.");
      }
    }, 6000);
    c.onopen = () => {
      if (c === socket) send({ ...intent, protocol });
    };
    c.onmessage = (e) => {
      if (c !== socket) return;
      let m;
      try {
        m = JSON.parse(e.data);
      } catch {
        return;
      }
      if (m.type === "room") {
        pending = false;
        clearTimeout(timer);
        room(m);
      } else if (m.type === "frame") {
        received = performance.now();
        frame(m);
      } else if (m.type === "notice") {
        if (pending) {
          clearTimeout(timer);
          disconnect();
        }
        notice(m.text);
      }
    };
    c.onclose = () => {
      clearTimeout(timer);
      if (c !== socket) return;
      disconnect();
      end("Crew connection closed. Rejoin a waiting crew or play solo.");
    };
    c.onerror = () => {};
  }
  return {
    connect,
    send,
    disconnect,
    async list() {
      const r = await fetch(new URL("crews", document.baseURI), {
        cache: "no-store",
        signal: AbortSignal.timeout(4500),
      });
      if (!r.ok) throw Error("Directory offline");
      return r.json();
    },
    input(i, now) {
      pulse ||= i.dash;
      strike ||= i.swing;
      cast ||= i.skill;
      if (now - lastSend < 50) return;
      lastSend = now;
      send({
        type: "input",
        x: i.x,
        z: i.z,
        swing: strike,
        dash: pulse,
        skill: cast,
      });
      pulse = cast = strike = false;
    },
    neutral() {
      pulse = cast = strike = false;
      send({
        type: "input",
        x: 0,
        z: 0,
        swing: false,
        dash: false,
        skill: false,
      });
    },
    remember(s) {
      previous = s;
    },
    pose(s, now) {
      if (
        !previous ||
        previous.phase !== s.phase ||
        previous.line !== s.line ||
        s.clock < previous.clock
      )
        return s;
      const f = Math.min(1, Math.max(0, (now - received) / 75));
      const lerp = (a, b) => ({
        ...b,
        x: a.x + (b.x - a.x) * f,
        z: a.z + (b.z - a.z) * f,
      });
      return {
        ...s,
        p: lerp(previous.p, s.p),
        peers: s.peers.map((v) => {
          const old = previous.peers?.find((k) => k.slot === v.slot);
          return old ? { ...v, p: lerp(old.p, v.p) } : v;
        }),
      };
    },
  };
}
