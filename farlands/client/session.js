// A session reconnects using the original HttpOnly cookie. Never resend a reward request
// or create a second traveler here: the next snapshot resolves any uncertain outcome.
export function connect({ onState, onEvent, onPause, onFail, onLatency }) {
  const url = new URL('./socket', location.href);
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  let link,
    stopped = false,
    joined = false,
    ready = false,
    attempt = 0,
    stalled = false;
  let retry,
    deadline,
    received,
    paintedAt,
    pingAt,
    nonce = 0;
  const now = () => performance.now();
  const online = () => ready && !stalled && link?.readyState === WebSocket.OPEN;
  function send(message) {
    if (!online()) return false;
    link.send(JSON.stringify(message));
    return true;
  }
  function reset() {
    clearTimeout(retry);
    clearTimeout(deadline);
    ready = false;
    if (!link) return;
    link.onmessage = link.onclose = null;
    link.close();
    link = null;
  }
  function stop() {
    stopped = true;
    reset();
    clearInterval(heartbeat);
  }
  function failed(reason) {
    stop();
    onFail(reason);
  }
  function retrySoon() {
    reset();
    if (stopped) return;
    if (!joined || attempt >= 3)
      return failed('Could not reach the valley. Check your connection and retry.');
    onPause('Reconnecting to the valley…');
    retry = setTimeout(open, [550, 1450, 3000][attempt++]);
  }
  function ping() {
    pingAt = now();
    send({ type: 'ping', nonce: ++nonce });
  }
  function open() {
    const socket = (link = new WebSocket(url));
    deadline = setTimeout(retrySoon, 16000);
    socket.onclose = retrySoon;
    socket.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.type === 'busy') {
        if (joined) return retrySoon();
        return failed('Your traveler is already here. Close the other tab before rejoining.');
      }
      if (m.type === 'full') return failed('The vale is full. Come back in a little while.');
      if (m.type === 'resync') return retrySoon();
      if (m.type === 'pong') {
        if (m.nonce === nonce) onLatency(Math.round(now() - pingAt));
        return;
      }
      if (m.type !== 'state') {
        onEvent(m);
        return;
      }
      if (m.protocol !== 10)
        return failed('The valley has changed. Refresh to load the current version.');
      const fresh = !ready;
      clearTimeout(deadline);
      received = now();
      stalled = false;
      ready = joined = true;
      attempt = 0;
      onState(m, received, fresh);
      if (fresh) paintedAt = pingAt = undefined;
    };
  }
  const heartbeat = setInterval(() => {
    if (!ready) return;
    const age = now() - received;
    if (age > 6000) return retrySoon();
    if (age > 1500 && !stalled) {
      stalled = true;
      onPause('Connection delayed · walking paused');
    }
    if (!stalled && now() - pingAt > 4000) ping();
  }, 250);
  open();
  // Wait for actual paint; shader compilation and initial terrain creation are not network time.
  function painted() {
    if (!ready || stalled || pingAt !== undefined) return;
    paintedAt ??= now();
    if (now() - paintedAt >= 2500) ping();
  }
  return { send, stop, painted, online };
}
