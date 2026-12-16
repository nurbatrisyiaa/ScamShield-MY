'use strict';
(() => {
  const install = $('pwa-install');
  const guide = $('pwa-guide');
  const status = $('pwa-status');
  const help = $('pwa-instructions');
  const connection = $('pwa-connection');
  let prompt = null;
  let state = 'Preparing offline tools…';
  let installed = false;
  let registrationRef = null, verification = 0;
  const shellFiles = ['./','style.css','engine.js','i18n.js','script.js','qr.js','pwa.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','vendor/jsqr-1.4.0/jsQR.js'];
  async function verifyOffline() {
    const token = ++verification;
    if (!registrationRef || !navigator.serviceWorker.controller) return;
    try {
      const cacheName = 'scamshield-shell:' + registrationRef.scope + ':2.0-public2';
      const names = await caches.keys();
      const cache = names.includes(cacheName) ? await caches.open(cacheName) : null;
      const entries = cache ? await Promise.all(shellFiles.map(f=>cache.match(new URL(f,registrationRef.scope).href))) : [];
      if (token !== verification) return;
      state = registrationRef.waiting ? 'An update is ready. Close all ScamShield windows and reopen.' : entries.length === shellFiles.length && entries.every(r=>r && r.ok && !r.redirected) ? 'Core tools prepared for offline use.' : 'Offline files are incomplete. While connected, clear this site’s data and reload.';
      render();
    } catch (_) {if(token===verification){state='Offline setup failed. Reconnect and reload to try again.';render();}}
  }
  const standalone = matchMedia('(display-mode: standalone)');
  const isInstalled = () => installed || standalone.matches || navigator.standalone === true;
  function render() {
    const active = isInstalled();
    install.hidden = active || !prompt;
    guide.hidden = active;
    help.hidden = active || guide.getAttribute('aria-expanded') !== 'true';
    status.textContent = t(state);
    connection.textContent = t(active ? 'App mode' : navigator.onLine ? 'Online' : 'Offline');
    connection.dataset.offline = String(!navigator.onLine);
  }
  guide.addEventListener('click', () => {
    guide.setAttribute('aria-expanded', String(guide.getAttribute('aria-expanded') !== 'true'));
    render();
  });
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    prompt = event;
    render();
  });
  install.addEventListener('click', async () => {
    if (!prompt) return;
    const pending = prompt;
    prompt = null;
    render();
    try { await pending.prompt(); await pending.userChoice; } catch (_) { /* browser installation menu remains available */ }
    render();
  });
  window.addEventListener('appinstalled', () => {installed = true; prompt = null; render();});
  standalone.addEventListener?.('change', render);
  window.addEventListener('online', render);
  window.addEventListener('offline', render);
  document.addEventListener('scamshield-language-change', render);
  const theme = document.querySelector('meta[name=theme-color]');
  const setThemeColor = () => theme.content = root.dataset.theme === 'light' ? '#f5f8f7' : '#141e2b';
  new MutationObserver(setThemeColor).observe(root, {attributes:true, attributeFilter:['data-theme']});
  setThemeColor();
  if (!['https:', 'http:'].includes(location.protocol) || !window.isSecureContext || !('serviceWorker' in navigator)) {
    state = 'Offline setup needs HTTPS or localhost and a supported browser.';
    render();
    return;
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (navigator.serviceWorker.controller) verifyOffline();
    render();
  });
  navigator.serviceWorker.register('./sw.js', {scope:'./',updateViaCache:'none'}).then(registration => {
    registrationRef = registration;
    function watch(worker) {
      if (!worker) return;
      const onState = () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller && registration.waiting) {
          state = 'An update is ready. Close all ScamShield windows and reopen.'; render();
        } else if (worker.state === 'redundant' && !navigator.serviceWorker.controller) {
          state = 'Offline setup failed. Reconnect and reload to try again.'; render();
        }
      };
      worker.addEventListener('statechange', onState);
      onState();
    }
    watch(registration.installing);
    registration.addEventListener('updatefound', () => watch(registration.installing));
    navigator.serviceWorker.ready.then(() => {
      state = registration.waiting ? 'An update is ready. Close all ScamShield windows and reopen.' : navigator.serviceWorker.controller ? 'Preparing offline tools…' : 'Reload once to finish offline setup.';
      render();
      verifyOffline();
    });
  }).catch(() => {state = 'Offline setup failed. Reconnect and reload to try again.'; render();});
  window.addEventListener('focus',verifyOffline);
  render();
})();
