const RECOVER_AFTER = 1500;
const FADE_MS = 450;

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
    leaving = false;
    veil.classList.remove('is-active');
  };

  // The browser tears the page down the instant it unloads, so a fade started then is rarely seen.
  // Where we can, start the fade first and leave once it has finished: the refresh shortcut and
  // same-tab links. The browser's own reload/back buttons still get the best-effort fade below.
  let leaving = false;
  const leaveAfterFade = (go) => {
    if (leaving) return;
    leaving = true;
    veil.classList.add('is-active');
    setTimeout(go, FADE_MS);
  };

  window.addEventListener('keydown', (event) => {
    const reload = event.key === 'F5' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'r');
    if (!reload) return;
    event.preventDefault();
    leaveAfterFade(() => window.location.reload());
  });

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;
    const url = new URL(link.href, window.location.href);
    if (!/^https?:$/.test(url.protocol)) return;
    if (url.origin === window.location.origin && url.pathname === window.location.pathname && url.hash) return;
    event.preventDefault();
    leaveAfterFade(() => window.location.assign(url.href));
  });

  window.addEventListener('beforeunload', show);
  window.addEventListener('pagehide', show);
  window.addEventListener('pageshow', hide);
}
