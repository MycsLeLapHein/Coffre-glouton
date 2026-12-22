// Installation depuis le navigateur (écran d'accueil du téléphone ou application sur ordinateur).
'use strict';
(() => {
  const bouton = document.getElementById('installer'), aide = document.getElementById('aideInstall');
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone) return;
  let invite = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite = e; bouton.hidden = false; });
  addEventListener('appinstalled', () => { bouton.hidden = true; });
  // Safari sur iPhone et iPad ne propose pas de bouton : on explique le geste.
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) bouton.hidden = false;
  bouton.onclick = async () => {
    if (!invite) { aide.hidden = false; return; }
    invite.prompt();
    await invite.userChoice;
    invite = null; bouton.hidden = true;
  };
})();
