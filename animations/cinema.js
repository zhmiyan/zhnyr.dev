(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const video = $('film');
  const playButton = $('start');
  const cinema = $('cinema');
  const films = [...document.querySelectorAll('a[data-film]')];
  const matchLocation = () => films.find(el => el.dataset.film === location.hash.slice(1)) || films[0];
  let current;
  let attempt = 0;
  let noticeTimer;

  function showCover(replay = false) {
    video.controls = false;
    video.tabIndex = -1;
    $('verb').textContent = replay ? 'Replay' : 'Play';
    playButton.hidden = false;
    playButton.setAttribute('aria-label', `${$('verb').textContent} ${$('name').textContent}`);
  }

  function select(film) {
    if (current === film) return;
    ++attempt;
    video.pause();
    current = film;
    const title = film.querySelector('strong').textContent;
    const info = film.querySelector('small').textContent;
    const version = film.dataset.version || info.match(/v\d+/)?.[0];
    const identifier = version ? `${title} · ${version}` : title;
    document.title = `${identifier} · Pocket Cinema`;
    $('name').textContent = title;
    $('length').textContent = (version ? version + ' · ' : '') + info.split(' · ').pop();
    $('summary').textContent = film.dataset.logline;
    $('manual').hidden = true;
    $('copy-label').textContent = 'Copy link';
    $('problem').hidden = true;
    cinema.dataset.shape = film.dataset.shape;
    cinema.dataset.long = String(title.length > 20);
    for (const row of films) row.removeAttribute('aria-current');
    current.setAttribute('aria-current', 'true');
    if (film.closest('details')) $('archive').open = true;
    video.setAttribute('aria-label', identifier);
    video.poster = film.querySelector('img').src;
    if (video.src !== film.href) {
      video.src = film.href;
      video.load();
    }
    $('save').href = $('direct').href = film.href;
    $('save').download = film.getAttribute('href').split('/').pop();
    const edition = $('edition');
    if (edition) {
      edition.hidden = !film.dataset.edition;
      if (film.dataset.edition) edition.href = film.dataset.edition;
      else edition.removeAttribute('href');
    }
    showCover();
  }

  function play() {
    const id = ++attempt;
    $('problem').hidden = true;
    video.tabIndex = 0;
    video.controls = true;
    playButton.hidden = true;
    if (video.error) video.load();
    if (video.ended) video.currentTime = 0;
    const result = video.play(); // directly in the tap handler for mobile browser audio policies
    video.focus({preventScroll: true});
    result?.catch(error => {
      if (id !== attempt || error.name === 'AbortError') return;
      showCover();
      $('problem').hidden = false;
    });
  }

  playButton.addEventListener('click', play);
  video.addEventListener('ended', () => {
    if (!video.ended) return;
    if (!document.fullscreenElement && !video.webkitDisplayingFullscreen) showCover(true);
  });
  video.addEventListener('playing', () => {
    $('problem').hidden = true;
    playButton.hidden = true;
    video.controls = true;
  });
  video.addEventListener('error', () => {
    if (!video.error) return;
    $('problem').hidden = false;
    showCover();
  });
  for (const row of films) {
    row.addEventListener('click', event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const hash = '#' + row.dataset.film;
      if (hash !== location.hash) history.pushState(null, '', hash);
      select(row);
      video.closest('.theater').scrollIntoView({block: 'nearest', behavior: 'instant'});
      play();
    });
  }
  function restore() { select(matchLocation()); }
  window.addEventListener('popstate', restore);
  window.addEventListener('hashchange', restore);
  $('browse').hidden = false;
  $('browse').addEventListener('click', () => {
    $('collection').focus({preventScroll: true});
    $('collection').scrollIntoView({block: 'start', behavior: 'instant'});
  });
  $('copy').hidden = false;
  $('copy').addEventListener('click', async () => {
    const link = new URL(location.href);
    link.search = '';
    link.hash = current.dataset.film;
    clearTimeout(noticeTimer);
    try {
      await navigator.clipboard.writeText(link.href);
      $('copy-label').textContent = 'Copied!';
      noticeTimer = setTimeout(() => { $('copy-label').textContent = 'Copy link'; }, 1900);
    } catch {
      const field = $('manual');
      field.value = link.href;
      field.hidden = false;
      field.focus();
      field.select();
    }
  });
  restore();
})();
