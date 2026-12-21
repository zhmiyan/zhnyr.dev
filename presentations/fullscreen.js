// Both pages are usable without the Fullscreen API (including embedded views).
function installFullscreen() {
  const button = document.querySelector('#fullscreen');
  if (!document.fullscreenEnabled) {
    button.hidden = true;
    return;
  }
  document.addEventListener('fullscreenchange', () => {
    button.title = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(!!document.fullscreenElement));
  });
  button.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      button.hidden = true;
    }
  });
}
installFullscreen();
