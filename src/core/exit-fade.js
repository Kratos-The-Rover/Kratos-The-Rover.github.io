const RECOVER_AFTER = 1500;

export function initExitFade() {
  const veil = document.createElement('div');
  veil.className = 'exit-fade';
  veil.setAttribute('aria-hidden', 'true');
  document.body.appendChild(veil);

  let recover = 0;
  const show = () => {
    veil.classList.add('is-active');
    clearTimeout(recover);
    // mailto:/tel: links and cancelled navigations keep the page open: fade back in
    recover = setTimeout(hide, RECOVER_AFTER);
  };
  const hide = () => {
    clearTimeout(recover);
    veil.classList.remove('is-active');
  };

  window.addEventListener('beforeunload', show);
  window.addEventListener('pagehide', show);
  window.addEventListener('pageshow', hide);
}
