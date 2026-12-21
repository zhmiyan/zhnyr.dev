// Only load SoundCloud after the first deliberate interaction. The art stays
// available in an offline copy and if the embedded player is blocked.
(() => {
  const control = document.querySelector('#music');
  const panel = document.querySelector('#player');
  const host = document.querySelector('#widget');
  const note = document.querySelector('#note');
  let widget, ready = false, wanted = false, loading = false;
  let startTimer, noteTimer;

  function notify(text) {
    clearTimeout(noteTimer);
    note.textContent = text;
    note.hidden = false;
    noteTimer = setTimeout(() => { note.hidden = true; }, 3000);
  }
  function status(on) {
    clearTimeout(startTimer);
    control.setAttribute('aria-pressed', String(on));
    wanted = on;
    note.hidden = true;
  }
  function failed() {
    status(false);
    loading = ready = false;
    widget = null;
    host.replaceChildren();
    panel.hidden = false;
  }
  function play() {
    clearTimeout(startTimer);
    // If an embedded frame needs its own gesture, expose its real play button.
    startTimer = setTimeout(() => { if (wanted) panel.hidden = false; }, 9000);
    widget.play();
  }
  function mount() {
    const iframe = document.createElement('iframe');
    iframe.title = 'we fell in love in october by girl in red · SoundCloud';
    iframe.allow = 'autoplay; encrypted-media';
    iframe.src = 'https://w.soundcloud.com/player/?url=https%3A%2F%2Fapi.soundcloud.com%2Ftracks%2F292549863&auto_play=false&show_artwork=false&show_comments=false&show_related=false&color=%23da3158';
    host.replaceChildren(iframe);
    const api = window.SC.Widget;
    const player = api(iframe);
    widget = player;
    player.bind(api.Events.READY, () => {
      if (widget !== player) return;
      ready = true;
      loading = false;
      player.setVolume(55);
      if (wanted) play();
    });
    player.bind(api.Events.PLAY, () => {
      if (player !== widget) return;
      status(true);
      panel.hidden = true;
    });
    player.bind(api.Events.PAUSE, () => { if (player === widget) status(false); });
    player.bind(api.Events.FINISH, () => {
      if (player !== widget) return;
      status(false);
      player.seekTo(0);
    });
    player.bind(api.Events.ERROR, () => { if (player === widget) failed(); });
  }
  function connect() {
    loading = true;
    startTimer = setTimeout(() => { if (wanted) panel.hidden = false; }, 12000);
    if (window.SC?.Widget) return mount();
    const script = document.createElement('script');
    script.src = 'https://w.soundcloud.com/player/api.js';
    script.onload = () => { if (window.SC?.Widget) mount(); else failed(); };
    script.onerror = failed;
    document.head.append(script);
  }
  control.addEventListener('click', () => {
    panel.hidden = true;
    if (!navigator.onLine && !wanted) return notify('Connect to listen on SoundCloud');
    wanted = !wanted;
    if (!wanted) {
      clearTimeout(startTimer);
      if (ready) widget.pause();
      note.hidden = true;
    } else if (ready) play();
    else if (!loading) connect();
  });
  document.querySelector('#close').onclick = () => { panel.hidden = true; control.focus(); };
  document.addEventListener('keydown', event => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') panel.hidden = true;
    if (event.key.toLowerCase() === 'm') {
      panel.hidden = !panel.hidden;
      if (!panel.hidden && !ready && !loading) connect();
    }
    if (event.key === 'Enter' && event.target === document.body) control.click();
  });
})();
