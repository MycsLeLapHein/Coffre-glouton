// Notification de mise à jour : « une version est disponible », puis « voici les nouveautés ».
'use strict';
(() => {
  const CLE_VUE = 'coffre-glouton/version';
  const lire = () => { try { return localStorage.getItem(CLE_VUE); } catch (e) { return VERSION; } };
  const noter = () => { try { localStorage.setItem(CLE_VUE, VERSION); } catch (e) { /* stockage refusé */ } };
  const boite = document.getElementById('maj');
  let enAttente = null; // jamais de fenêtre pendant une expédition

  function montrer(titre, lignes, action, libelle) {
    boite.textContent = '';
    const t = document.createElement('b'); t.textContent = titre; boite.append(t);
    if (lignes.length) {
      const ul = document.createElement('ul');
      for (const l of lignes) { const li = document.createElement('li'); li.textContent = l; ul.append(li); }
      boite.append(ul);
    }
    const ok = document.createElement('button'); ok.type = 'button'; ok.textContent = libelle;
    ok.onclick = () => { enAttente = null; boite.hidden = true; action(); };
    boite.append(ok);
    enAttente = boite;
    afficher();
  }
  const afficher = () => { boite.hidden = !enAttente || !document.getElementById('hud').hidden; };
  new MutationObserver(afficher).observe(document.getElementById('hud'), { attributes: true, attributeFilter: ['hidden'] });

  // Première ouverture après une mise à jour : on résume ce qui a changé (pas pour un nouveau joueur).
  const vue = lire();
  let joueur = false;
  try { joueur = !!localStorage.getItem('coffre-glouton/v1'); } catch (e) { /* stockage refusé */ }
  if (vue !== VERSION && joueur) montrer('Jeu mis à jour !', NOUVEAUTES, noter, 'Compris');
  else noter();

  async function verifier() {
    if (!location.protocol.startsWith('http')) return;
    try {
      const texte = await (await fetch('src/version.js', { cache: 'no-store' })).text();
      const trouve = /VERSION = '([^']+)'/.exec(texte);
      if (trouve && trouve[1] !== VERSION) montrer('Une mise à jour est disponible', ['Ta progression est conservée.'], () => location.reload(), 'Mettre à jour');
    } catch (e) { /* hors ligne */ }
  }
  verifier();
  setInterval(verifier, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) verifier(); });
})();
