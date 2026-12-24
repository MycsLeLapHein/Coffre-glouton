// Affichage, entrées et écrans.
'use strict';
const CLE = 'coffre-glouton/v1';
const $ = (id) => document.getElementById(id);
const el = (tag, cls, texte) => { const e = document.createElement(tag); if (cls) e.className = cls; if (texte !== undefined) e.textContent = texte; return e; };
const cv = $('cv'), g = cv.getContext('2d');

const images = {};
const charge = (nom, src) => { images[nom] = new Image(); images[nom].src = 'assets/img/' + src + '.png'; };
for (const n of ['donjon', 'creatures']) charge(n, n);
for (const n of ['palmier', 'navire', 'piece', 'pile', 'tileset_v6', ...new Set(Object.values(A).map((s) => s.f))]) charge(n, 'pirate/' + n);
charge('icones', 'pirate/icon_sheet');
const COLONNES = { donjon: 12, creatures: 10, icones: 8 };
// La caméra montre une partie de l'île (le canevas fait 960 × 576).
const VUE = { l: 960, h: 576 }, MINI = { x: 752, y: 453, l: 200, h: 115 };
const cam = { x: (LARG - VUE.l) / 2, y: (HAUT - VUE.h) / 2 };
const touches = new Set();
let souris = null;
// Téléphone : le jeu remplit l'écran (portrait ou paysage) et se joue au doigt.
const tactile = matchMedia('(pointer: coarse)');
let mobile = false, zoom = 1; // zoom : pixels du canevas par pixel d'écran
function dimensionner() {
  mobile = tactile.matches || innerWidth < 760;
  document.body.classList.toggle('mobile', mobile);
  if (mobile) {
    const r = $('jeu').getBoundingClientRect();
    zoom = Math.min((r.width < r.height ? 560 : 540) / Math.min(r.width, r.height), LARG / r.width, HAUT / r.height);
    VUE.l = Math.round(r.width * zoom); VUE.h = Math.round(r.height * zoom);
    const l = Math.round(Math.min(r.width * 0.3, 170) * zoom), h = Math.round(l * HAUT / LARG);
    // au-delà de 7 pirates, la barre d'équipage passe sur deux rangs
    Object.assign(MINI, { x: VUE.l - l - 8, y: VUE.h - h - Math.round((Object.keys(S.heros).length > 7 ? 130 : 76) * zoom), l, h });
  } else {
    zoom = 1; VUE.l = 960; VUE.h = 576;
    Object.assign(MINI, { x: 752, y: 453, l: 200, h: 115 });
  }
  cv.width = VUE.l; cv.height = VUE.h;
  if (M) placerCam(cam.x, cam.y); else centrer();
  ajusterRot();
}
const centrer = () => placerCam((LARG - VUE.l) / 2, (HAUT - VUE.h) / 2);
addEventListener('resize', dimensionner);
// Pendant le Grand Rot la vue est fixée sur le coffre : tout doit retomber à l'écran, hors des boutons.
function ajusterRot() {
  if (!M) return;
  M.zoneRot = { rx: Math.min(330, VUE.l / 2 - 40 * zoom), ry: Math.max(100, Math.min(300, VUE.h / 2 - (mobile ? 110 : 80) * zoom)) };
}
function placerCam(x, y) { cam.x = Math.max(0, Math.min(LARG - VUE.l, x)); cam.y = Math.max(0, Math.min(HAUT - VUE.h, y)); }

let S = charger(), M = null, choisi = 'mousse', selection = 'barre', onglet = 'talents', pause = false, fond = null;

function charger() {
  try { const s = JSON.parse(localStorage.getItem(CLE)); if (s && s.v === 1) return migrer(Object.assign(sauvegardeNeuve(), s)); } catch (e) { /* sauvegarde illisible : on repart de zéro */ }
  return sauvegardeNeuve();
}
const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) { /* stockage refusé */ } };

function nombre(n) {
  n = Math.floor(n);
  if (n < 10000) return String(n);
  const unites = ['', ' k', ' M', ' Md', ' B', ' Bd', ' T'];
  let i = 0;
  while (n >= 1000 && i < unites.length - 1) { n /= 1000; i++; }
  return (n >= 1000 ? n.toExponential(2) : n.toFixed(n < 100 ? 2 : 1)) + unites[i];
}

function tuile(ctx, ref, x, y, t) {
  if (!Array.isArray(ref)) return void ctx.drawImage(images[ref.f], (ref.repos[2] || 0) * ref.c, ref.repos[0] * ref.h, ref.c, ref.h, x, y, t, t);
  const [feuille, n] = ref, c = COLONNES[feuille];
  ctx.drawImage(images[feuille], (n % c) * 16, Math.floor(n / c) * 16, 16, 16, x, y, t, t);
}
function icone(ref, taille = 40) {
  const c = el('canvas', 'ic'); c.width = c.height = taille;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; tuile(x, ref, 0, 0, taille);
  return c;
}

// L'île de la région, dessinée une seule fois.
function peindreFond(region) {
  const ile = region.niveau % REGIONS.length;
  const c = document.createElement('canvas'); c.width = LARG; c.height = HAUT;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  let graine = 7 + ile * 101;
  const a = () => (graine = (graine * 48271) % 2147483647) / 2147483647;
  x.fillStyle = region.mer; x.fillRect(0, 0, LARG, HAUT);
  x.fillStyle = 'rgba(255,255,255,.18)';
  for (let k = 0; k < 420; k++) { const px = Math.floor(a() * LARG / 4) * 4, py = Math.floor(a() * HAUT / 4) * 4; x.fillRect(px, py, 16, 4); x.fillRect(px + 16, py + 4, 16, 4); }
  // contours en « marches d'escalier » pour garder le grain pixel
  const phase = a() * 6;
  const rivage = (marge, couleur) => {
    x.fillStyle = couleur;
    for (let py = 0; py < HAUT; py += 8) for (let px = 0; px < LARG; px += 8) {
      const dx = (px + 4 - COFFRE.x) / (ILE.rx + marge), dy = (py + 4 - COFFRE.y) / (ILE.ry + marge), ang = Math.atan2(dy, dx);
      if (Math.hypot(dx, dy) < 1 + 0.025 * Math.sin(ang * 7 + phase) + 0.015 * Math.sin(ang * 17)) x.fillRect(px, py, 8, 8);
    }
  };
  rivage(72, 'rgba(255,255,255,.35)'); rivage(48, '#a98a62'); rivage(34, region.sable);
  const tache = (cx, cy, r, couleur) => {
    x.fillStyle = couleur;
    for (let py = -r; py < r; py += 8) for (let px = -r * 2; px < r * 2; px += 8) if (Math.hypot(px / 2, py) < r * (0.85 + a() * 0.2)) x.fillRect(cx + px, cy + py, 8, 8);
  };
  const auHasard = (min, max) => { const ang = a() * 6.28, r = min + (max - min) * Math.sqrt(a()); return [Math.round(COFFRE.x + Math.cos(ang) * ILE.rx * r), Math.round(COFFRE.y + Math.sin(ang) * ILE.ry * r)]; };
  for (let k = 0; k < 16; k++) tache(...auHasard(0.3, 0.75), 30 + a() * 60, region.herbe);
  tache(COFFRE.x, COFFRE.y, 70, '#b9935f');
  // rochers, troncs, crâne, corail et herbes découpés dans la planche de décor
  const objets = [[113, 21, 14, 10], [113, 37, 14, 10], [113, 50, 14, 12], [81, 19, 30, 11], [81, 35, 30, 11], [113, 81, 15, 14], [113, 98, 15, 14], [49, 18, 5, 5], [59, 24, 5, 5]];
  for (let k = 0; k < 170; k++) {
    const [sx, sy, sl, sh] = objets[k < 90 ? 7 + (k % 2) : Math.floor(a() * 7)], [px, py] = auHasard(0.18, 0.98);
    x.drawImage(images.tileset_v6, sx, sy, sl, sh, px, py, sl * 3, sh * 3);
  }
  const palmiers = Array.from({ length: region.palmiers }, () => auHasard(0.55, 1)).sort((p, q) => p[1] - q[1]);
  for (const [px, py] of palmiers) {
    x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(px, py, 34, 10, 0, 0, 7); x.fill();
    x.drawImage(images.palmier, px - 62, py - 126, 125, 130);
  }
  x.drawImage(images.navire, 40, HAUT - 160, 536, 135);
  return c;
}

function sprite(ref, x, y, echelle, o = {}) {
  let t = 16 * echelle, l = t, h = t, src = null;
  if (!Array.isArray(ref)) {
    const [ligne, n, debut = 0] = o.attaque ? ref.attaque : o.marche ? ref.marche : ref.repos;
    src = [Math.floor((o.temps || 0) * (o.attaque ? 16 : 8)) % n * ref.c + debut * ref.c, ligne * ref.h, ref.c, ref.h];
    // les grandes planches (32 px) ont de la marge autour du personnage
    const k = ref.c === 32 && ref.h === 32 ? 0.7 : 1;
    l = ref.c * echelle * k; h = ref.h * echelle * k;
  }
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y + h * 0.42, l * 0.3, h * 0.1, 0, 0, 7); g.fill();
  g.save(); g.translate(Math.round(x), Math.round(y - (o.saut || 0)));
  if (o.gauche) g.scale(-1, 1);
  if (o.filtre) g.filter = o.filtre;
  if (src) g.drawImage(images[ref.f], ...src, -l / 2, -h / 2, l, h); else tuile(g, ref, -t / 2, -t / 2, t);
  g.restore();
}

function dessiner() {
  g.imageSmoothingEnabled = false;
  g.save(); g.translate(-Math.round(cam.x), -Math.round(cam.y));
  g.drawImage(fond, 0, 0);
  if (!M) { g.restore(); return; }
  if (M.boss && M.boss.onde < 1.2) {
    g.fillStyle = 'rgba(255,90,60,.25)'; g.beginPath(); g.arc(M.boss.x, M.boss.y, 120, 0, 7); g.fill();
  }
  for (const p of M.pieces) {
    if (p.vie < 3 && Math.floor(p.vie * 8) % 2) continue;
    g.drawImage(images[p.v >= 4 * M.region.or ? 'pile' : 'piece'], Math.round(p.x - 20), Math.round(p.y - 20), 40, 40);
  }
  // Le Coffre Glouton, au centre de l'île, grossit à chaque évolution.
  const evo = EVOLUTIONS[M.evolution], t = 72 + M.evolution * 14;
  const coffre = { y: COFFRE.y, dessin: () => {
    g.fillStyle = evo.couleur; g.globalAlpha = 0.35; g.beginPath(); g.arc(COFFRE.x, COFFRE.y, t * 0.62 + Math.sin(M.t * 4) * 3, 0, 7); g.fill(); g.globalAlpha = 1;
    tuile(g, ['donjon', M.phase === 'rot' || M.chaine > 0.9 ? 92 : 89], COFFRE.x - t / 2, COFFRE.y - t / 2, t);
  } };
  for (const a of [...M.monstres, ...M.heros, coffre].sort((a, b) => a.y - b.y)) {
    if (a.dessin) a.dessin();
    else if (a.type) {
      const t0 = HEROS[a.type].tuile;
      sprite(t0, a.x, a.y, 2.8, { attaque: a.frappe > 0, marche: a.marche, gauche: a.gauche, temps: M.t, saut: a.marche ? Math.abs(Math.sin(M.t * 10)) * 3 : 0 });
      if (a.stun > 0) { g.fillStyle = '#ffe96a'; g.fillText('✶ ✶', a.x, a.y - 30); }
    } else {
      const filtre = a.touche > 0 ? 'brightness(2.5)' : a.dore ? 'sepia(1) saturate(6) brightness(1.3)' : null;
      sprite(a.tuile, a.x, a.y, a.taille * (a.boss ? 1.2 : 1.25), { marche: true, gauche: Math.cos(a.cap) < 0, temps: M.t + a.max % 1 + a.taille, filtre });
      if (a.lent > 0) { g.fillStyle = 'rgba(160,220,255,.35)'; g.beginPath(); g.arc(a.x, a.y, 16, 0, 7); g.fill(); }
      if (a.pv < a.max && !a.boss) barre(a.x - 18, a.y - a.taille * 10 - 8, 36, 4, a.pv / a.max, '#e0524a');
    }
  }
  const p = M.pet;
  if (p) {
    const vole = p.type === 'perroquet' ? 18 + Math.sin(M.t * 8) * 5 : p.saute > 0 ? Math.sin(p.saute / 0.7 * Math.PI) * 50 : 0;
    sprite(FAMILIERS[p.type].tuile, p.x, p.y, p.type === 'requin' && p.saute > 0 ? 6 : 2.6, { marche: true, gauche: p.gauche, temps: M.t, saut: vole });
  }
  for (const t of M.tirs) { g.fillStyle = t.h.tir; g.beginPath(); g.arc(t.x, t.y, t.h.zone ? 8 : 4, 0, 7); g.fill(); }
  for (const f of M.effets) {
    g.globalAlpha = f.vie / f.max; g.strokeStyle = f.c; g.lineWidth = 4;
    g.beginPath(); g.arc(f.x, f.y, f.r * (1.2 - f.vie / f.max * 0.5), 0, 7); g.stroke(); g.globalAlpha = 1;
  }
  for (const x of M.textes) {
    g.globalAlpha = Math.min(1, x.vie * 2); g.fillStyle = '#20120c'; const txt = typeof x.t === 'number' ? nombre(x.t) : x.t; g.fillText(txt, x.x + 2, x.y + 2); g.fillStyle = x.c; g.fillText(txt, x.x, x.y); g.globalAlpha = 1;
  }
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.setLineDash([6, 6]); g.lineWidth = 2;
  g.beginPath(); g.arc(M.gant.x, M.gant.y, M.st.gant, 0, 7); g.stroke(); g.setLineDash([]);
  g.restore();
  if (M.boss) {
    const l = Math.min(400, VUE.l - 40), y = mobile ? Math.round(122 * zoom) : 16;
    barre((VUE.l - l) / 2, y, l, 14, M.boss.pv / M.boss.max, '#c0392b');
    g.fillStyle = '#fff'; g.fillText(M.region.gardien.nom, VUE.l / 2, y + 12);
  }
  if (M.phase !== 'rot') miniCarte();
}
function miniCarte() {
  const kx = MINI.l / LARG, ky = MINI.h / HAUT;
  g.fillStyle = '#20120c'; g.fillRect(MINI.x - 4, MINI.y - 4, MINI.l + 8, MINI.h + 8);
  g.drawImage(fond, MINI.x, MINI.y, MINI.l, MINI.h);
  const point = (o, couleur, t) => { g.fillStyle = couleur; g.fillRect(MINI.x + o.x * kx - t / 2, MINI.y + o.y * ky - t / 2, t, t); };
  for (const p of M.pieces) point(p, '#ffd34d', 2);
  for (const e of M.monstres) point(e, '#d63a2f', e.boss ? 8 : 3);
  for (const h of M.heros) point(h, '#ffffff', 4);
  point(COFFRE, '#8a4b1e', 8);
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(MINI.x + cam.x * kx, MINI.y + cam.y * ky, VUE.l * kx, VUE.h * ky);
}
function barre(x, y, l, h, part, couleur) {
  g.fillStyle = '#20120c'; g.fillRect(x - 2, y - 2, l + 4, h + 4);
  g.fillStyle = couleur; g.fillRect(x, y, l * Math.max(0, part), h);
}

function majHud() {
  const evo = EVOLUTIONS[M.evolution], suivant = EVOLUTIONS[M.evolution + 1];
  $('temps').textContent = Math.max(0, M.temps).toFixed(1);
  $('temps').append(el('small', '', 'Niveau ' + (M.region.niveau + 1)));
  $('evoNom').textContent = evo.nom + ' ×' + evo.mult;
  $('evoTxt').textContent = M.phase === 'rot' ? 'GRAND ROT ! +' + nombre(M.gain) : nombre(M.contenu) + (suivant ? ' / ' + nombre(suivant.seuil) : '');
  $('evoBarre').style.width = (suivant ? Math.min(100, (M.contenu - evo.seuil) / (suivant.seuil - evo.seuil) * 100) : 100) + '%';
  $('appBarre').style.width = M.appetit * 100 + '%';
  $('appTxt').textContent = 'Appétit ×' + (1 + M.appetit).toFixed(2);
  $('langue').disabled = M.recharge > 0;
  $('langue').textContent = M.recharge > 0 ? 'Langue ' + Math.ceil(M.recharge) + ' s' : mobile ? 'Langue' : 'Langue (Espace)';
  choisi = caseSuivante(M, choisi); // case vidée : on passe à la suivante
  for (const c of $('troupe').children) {
    const n = M.quota[c.dataset.type] || 0;
    c.querySelector('small').textContent = '× ' + n;
    c.classList.toggle('choisi', c.dataset.type === choisi);
    c.classList.toggle('vide', !n);
  }
}

const herosPossedes = () => Object.keys(HEROS).filter((k) => S.heros[k]);
function barreTroupe() {
  const z = $('troupe'); z.textContent = '';
  herosPossedes().forEach((k, i) => {
    const b = el('button', 'carte' + (k === choisi ? ' choisi' : ''));
    b.title = HEROS[k].nom;
    b.dataset.type = k;
    b.append(icone(HEROS[k].tuile), el('span', '', (i < 10 ? (i + 1) % 10 + ' · ' : '') + HEROS[k].nom), el('small'));
    b.onclick = () => { choisi = k; barreTroupe(); };
    z.append(b);
  });
}

function ecran(nom) {
  if (nom !== 'atelier') document.body.classList.remove('plein');
  for (const e of document.querySelectorAll('.ecran')) e.hidden = e.id !== nom;
  $('hud').hidden = nom !== null;
}

function accueil() {
  M = null; fond = peindreFond(infosNiveau(S.niveau)); centrer(); ecran('accueil');
  $('jouer').textContent = S.sorties ? 'Continuer' : 'Jouer';
  Son.musique('accueil');
}

function atelier() {
  M = null; fond = peindreFond(infosNiveau(S.niveau)); centrer(); ecran('atelier'); Son.musique('port'); sauver();
  $('bourse').textContent = nombre(S.or) + ' pièces d\'or';
  dessinerNiveaux();
  const attente = aReclamer(S);
  $('ongletQuetes').textContent = 'Quêtes' + (attente ? ' (' + attente + ' !)' : '');
  $('ongletTalents').classList.toggle('choisi', onglet === 'talents');
  $('ongletQuetes').classList.toggle('choisi', onglet === 'quetes');
  $('ongletCartes').classList.toggle('choisi', onglet === 'cartes');
  $('arbre').hidden = $('barreArbre').hidden = $('fiche').hidden = onglet !== 'talents';
  $('quetes').hidden = onglet !== 'quetes';
  $('cartes').hidden = onglet !== 'cartes';
  $('niveaux').hidden = onglet === 'cartes';
  $('atelier').classList.toggle('talents', onglet === 'talents');
  document.body.classList.toggle('plein', onglet === 'talents'); // la grande roue prend toute la fenêtre
  if (onglet === 'quetes') dessinerQuetes();
  if (onglet === 'cartes') dessinerCartes();
  if (onglet === 'talents') dessinerArbre(); // une fois visible, pour garder le défilement
  $('defi').textContent = 'Défier ' + infosNiveau(S.niveau).gardien.nom;
}

// Choix du niveau : on peut rejouer les anciens, et avancer en battant le gardien.
function dessinerNiveaux() {
  const z = $('niveaux'); z.textContent = '';
  const info = infosNiveau(S.niveau);
  const fleche = (texte, cible, titre) => {
    const b = el('button', 'fleche', texte);
    b.title = titre; b.id = titre === 'Niveau suivant' ? 'suivant' : titre === 'Niveau précédent' ? 'precedent' : 'dernier';
    b.disabled = cible < 0 || cible > S.debloque || cible === S.niveau;
    b.onclick = () => { S.niveau = cible; atelier(); };
    return b;
  };
  const centre = el('span', 'niveau');
  centre.title = 'Voir la carte';
  centre.onclick = () => { onglet = 'cartes'; atelier(); };
  centre.append(el('b', '', 'Niveau ' + (S.niveau + 1) + ' · ' + info.nom), el('small', '', S.niveau < S.debloque ? 'Gardien vaincu ✓' : 'Bats ' + info.gardien.nom + ' pour passer au niveau suivant'));
  z.append(fleche('◀', S.niveau - 1, 'Niveau précédent'), icone(info.gardien.tuile, 40), centre, fleche('▶', S.niveau + 1, 'Niveau suivant'), fleche('⏭', S.debloque, 'Dernier niveau'));
}

function dessinerQuetes() {
  const z = $('quetes'); z.textContent = '';
  const ligne = (titre, texte, q, i) => {
    const l = el('div', 'quete'), m = el('span', 'desc'), jauge = el('span', 'jauge'), plein = el('i');
    plein.style.width = Math.min(100, q.fait / q.but * 100) + '%'; jauge.append(plein);
    m.append(el('small', 'titre', titre), el('b', '', texte), jauge, el('small', '', nombre(q.fait) + ' / ' + nombre(q.but)));
    const b = el('button', 'achat', (q.fait >= q.but ? 'Récupérer ' : 'Prime : ') + nombre(primeQuete(S, q)));
    b.disabled = q.fait < q.but;
    b.onclick = () => { if (reclamer(S, i)) { Son.jouer('evolution'); atelier(); } };
    l.append(m, b); z.append(l);
  };
  const h = histoire(S);
  ligne('Journal du capitaine', h.texte, h, -1);
  quetes(S).contrats.forEach((c, i) => ligne('Contrat', texteContrat(c, nombre), c, i));
}

// Aperçu des cartes : un parcours de haut en bas, niveau 1 en premier.
const decors = {}; // l'île ne dépend que de son rang dans la boucle : peinte une fois
function carte(info, largeur, hauteur) {
  const ile = info.niveau % REGIONS.length, c = el('canvas'), x = c.getContext('2d');
  decors[ile] = decors[ile] || peindreFond(info);
  c.width = largeur; c.height = hauteur; x.imageSmoothingEnabled = false;
  x.drawImage(decors[ile], 0, 0, largeur, hauteur);
  const t = largeur / 10, poser = (ref, px, py, taille) => tuile(x, ref, largeur * px - taille / 2, hauteur * py - taille / 2, taille);
  [[0.24, 0.42], [0.3, 0.66], [0.72, 0.62], [0.68, 0.34], [0.42, 0.76], [0.8, 0.48]].forEach(([px, py], i) => poser(info.monstres[i % 3], px, py, t * 0.7));
  poser(D(89), 0.5, 0.52, t);
  poser(info.gardien.tuile, 0.5, 0.29, t * 1.7);
  return c;
}
function agrandir(info) {
  const z = $('loupe'); z.textContent = '';
  z.append(carte(info, 960, 576), el('b', '', 'Niveau ' + (info.niveau + 1) + ' · ' + info.nom + ' (toucher pour fermer)'));
  z.hidden = false;
}
function dessinerCartes() {
  const z = $('cartes'); z.textContent = '';
  const parcours = el('div', 'parcours');
  // tous les niveaux atteints, puis quelques-uns à venir
  for (let n = 0; n < S.debloque + 1 + REGIONS.length; n++) {
    const info = infosNiveau(n), ouvert = n <= S.debloque;
    const bloc = el('div', 'apercu' + (n === S.niveau ? ' choisi' : '') + (ouvert ? '' : ' ferme'));
    bloc.dataset.niveau = n + 1;
    const image = el('button', 'vignette'); image.title = 'Agrandir la carte'; image.append(carte(info, 320, 192)); image.onclick = () => agrandir(info);
    const texte = el('span', 'desc'), monstres = el('span', 'monstres'); info.monstres.forEach((t) => monstres.append(icone(t, 32)));
    const b = el('button', 'achat', n === S.niveau ? 'Cap actuel' : ouvert ? 'Mettre le cap' : '🔒 Bats le niveau ' + n);
    b.disabled = !ouvert || n === S.niveau;
    b.onclick = () => { S.niveau = n; atelier(); };
    texte.append(el('b', '', 'Niveau ' + (n + 1) + (n < S.debloque ? ' ✓' : '')), el('span', '', info.nom), monstres,
      el('small', '', info.gardien.nom), el('small', '', nombre(info.gardien.pv) + ' PV · prime ' + nombre(info.gardien.prime)), b);
    bloc.append(image, texte);
    parcours.append(bloc);
  }
  z.append(parcours);
  // on arrive directement sur le niveau choisi
  const ici = parcours.children[S.niveau];
  z.scrollTop = ici.offsetTop - (z.clientHeight - ici.offsetHeight) / 2;
}

// ---------- Arbre des talents ----------
// La roue : chaque talent a un rayon et un angle (voir data.js) ; le moyeu est au centre de la toile.
const ROUE = 1270, TAILLE = ROUE * 2;
const lieu = (r, a) => ({ x: ROUE + Math.cos(a) * r, y: ROUE + Math.sin(a) * r });
let loupe = null, pointVoulu = null; // loupe vide : on montre la roue entière
const iconeDe = (n, t) => (n.type === 'forge' || n.type === 'barre' || n.type === 'cale' ? t.fiche.ic : t.fiche.tuile);
const MARQUES = { fo: '⚔', sp: '★', d1: '⚔', d2: '★' };
const achetable = (t) => t.ouvert && t.prix !== null && S.or >= t.prix;
const vueEntiere = () => { const z = $('arbre'); return Math.min(z.clientWidth, z.clientHeight) / TAILLE; };

// Achète tout ce qui est à portée de bourse, du moins cher au plus cher.
function toutAcheter() {
  for (let k = 0; k < 2000; k++) {
    let mieux = null, prix = Infinity;
    for (const n of ARBRE) { const t = talent(S, n); if (achetable(t) && t.prix < prix) { mieux = n; prix = t.prix; } }
    if (!mieux) break;
    acheter(S, mieux);
  }
}

// Change le grossissement en gardant le même point au milieu.
function grossir(valeur, centre) {
  const z = $('arbre'), avant = loupe || vueEntiere();
  pointVoulu = centre || { x: (z.scrollLeft + z.clientWidth / 2) / avant, y: (z.scrollTop + z.clientHeight / 2) / avant };
  loupe = Math.max(vueEntiere(), Math.min(1.5, valeur));
  dessinerArbre();
}

function barreArbre() {
  const z = $('barreArbre'); z.textContent = '';
  let pris = 0, possible = 0; const prets = {};
  for (const n of ARBRE) {
    if (!n.branche) continue;
    const t = talent(S, n); if (t.niv) pris++;
    if (achetable(t)) { possible++; prets[n.branche] = (prets[n.branche] || 0) + 1; }
  }
  z.append(el('b', 'compte', pris + ' / ' + (ARBRE.length - 1)));
  const bouton = (texte, id, action, titre) => { const b = el('button', '', texte); b.id = id; if (titre) b.title = titre; b.onclick = action; z.append(b); return b; };
  RAYONS_NOMS.forEach((nom, i) => {
    const b = bouton(nom + (prets[nom] ? ' (' + prets[nom] + ')' : ''), 'rayon' + i, () => grossir(0.85, lieu(300, -Math.PI / 2 + i * Math.PI / 4)));
    b.dataset.branche = nom;
  });
  bouton('Roue entière', 'entiere', () => { loupe = null; dessinerArbre(); });
  bouton('−', 'dezoom', () => grossir((loupe || vueEntiere()) * 0.8), 'Dézoomer');
  bouton('+', 'zoom', () => grossir(Math.max(0.5, (loupe || vueEntiere()) * 1.25)), 'Zoomer');
  bouton('Tout acheter', 'tout', () => { toutAcheter(); Son.jouer('evolution'); atelier(); }, 'Achète tout ce que tu peux, du moins cher au plus cher').disabled = !possible;
}

// Le bois de la barre : moyeu, huit rayons, jante et poignées.
function dessinerRoue(svg) {
  const NS = 'http://www.w3.org/2000/svg';
  const poser = (balise, cls, attributs) => { const e = document.createElementNS(NS, balise); e.setAttribute('class', cls); for (const [k, v] of Object.entries(attributs)) e.setAttribute(k, v); svg.append(e); return e; };
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 4, ligne = (cls, r1, r2) => { const p = lieu(r1, a), q = lieu(r2, a); poser('line', cls, { x1: p.x, y1: p.y, x2: q.x, y2: q.y }); };
    ligne('bois rayon', 60, JANTE);
    ligne('bois manche', JANTE, 1150);
    ligne('bois poing', 870, 1140);
    const bout = lieu(1165, a); poser('circle', 'pommeau', { cx: bout.x, cy: bout.y, r: 34 });
  }
  for (const [cls, r] of [['jante', JANTE], ['filet', JANTE - 17], ['filet', JANTE + 17], ['moyeu', 74], ['filet', 52]]) poser('circle', cls, { cx: ROUE, cy: ROUE, r });
}

function dessinerArbre() {
  const z = $('arbre'), garde = z.firstChild && !pointVoulu && [z.scrollLeft, z.scrollTop]; z.textContent = '';
  if (!z.clientWidth) return;
  const k = loupe || vueEntiere();
  z.classList.toggle('entiere', !loupe);
  const cadre = el('div', 'cadre'), toile = el('div', 'toile');
  cadre.style.width = cadre.style.height = TAILLE * k + 'px';
  toile.style.width = toile.style.height = TAILLE + 'px'; toile.style.transform = 'scale(' + k + ')';
  cadre.append(toile); z.append(cadre);
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', TAILLE); svg.setAttribute('height', TAILLE);
  toile.append(svg);
  dessinerRoue(svg);
  RAYONS_NOMS.forEach((nom, i) => {
    // le nom du rayon, entre deux poignées
    const e = el('span', 'branche', nom), p = lieu(940, -Math.PI / 2 + i * Math.PI / 4 + Math.PI / 10);
    e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; toile.append(e);
  });
  const cases = new Map(ARBRE.map((n) => [n.id, n]));
  for (const n of ARBRE) {
    const t = talent(S, n), p = lieu(n.r, n.a);
    if (n.parent) {
      const parent = cases.get(n.parent), q = lieu(parent.r, parent.a), l = document.createElementNS(NS, 'line');
      l.setAttribute('class', t.niv ? 'lien pris' : 'lien');
      for (const [c, v] of [['x1', q.x], ['y1', q.y], ['x2', p.x], ['y2', p.y]]) l.setAttribute(c, v);
      svg.append(l);
    }
    const grand = n.grand || !n.parent;
    const b = el('button', grand ? 'noeud' : 'noeud petit');
    b.dataset.id = n.id;
    b.title = t.fiche.nom;
    b.style.left = p.x + 'px'; b.style.top = p.y + 'px';
    if (!t.ouvert) b.classList.add('ferme');
    if (t.niv) b.classList.add('pris');
    if (achetable(t)) b.classList.add('achetable');
    if (n.id === selection) b.classList.add('choisi');
    b.append(icone(iconeDe(n, t), grand ? 40 : 20));
    if (grand) {
      const marque = n.id[2] === '_' && MARQUES[n.id.slice(0, 2)];
      if (marque) b.append(el('i', 'marque', marque));
      if (n.type === 'forge') b.append(el('small', '', t.max === Infinity ? 'niv. ' + t.niv : t.niv + '/' + t.max));
      if (n.type === 'familier' && S.familier === n.id) b.append(el('small', '', 'à bord'));
      b.append(el('span', 'nom', n.id.startsWith('fo_') ? 'Entraînement' : t.fiche.nom));
    }
    b.onclick = () => {
      selection = n.id;
      if (!loupe) grossir(0.85, p); else dessinerArbre(); // depuis la vue d'ensemble, on plonge sur le talent
    };
    toile.append(b);
  }
  if (garde) [z.scrollLeft, z.scrollTop] = garde;
  else {
    const p = pointVoulu || { x: ROUE, y: ROUE };
    z.scrollLeft = p.x * k - z.clientWidth / 2; z.scrollTop = p.y * k - z.clientHeight / 2;
    pointVoulu = null;
  }
  barreArbre();
  fiche();
}
// À la souris, on fait glisser l'arbre ; au doigt, le défilement normal suffit.
(() => {
  const z = $('arbre'); let prise = null, glisse = false;
  z.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) { prise = { x: e.clientX, y: e.clientY, l: z.scrollLeft, t: z.scrollTop }; glisse = false; } });
  addEventListener('pointermove', (e) => {
    if (!prise) return;
    const dx = e.clientX - prise.x, dy = e.clientY - prise.y;
    if (Math.hypot(dx, dy) > 6) glisse = true;
    if (glisse) { z.scrollLeft = prise.l - dx; z.scrollTop = prise.t - dy; }
  });
  addEventListener('pointerup', () => { prise = null; });
  z.addEventListener('click', (e) => { if (glisse) { e.stopPropagation(); e.preventDefault(); glisse = false; } }, true);
})();
function fiche() {
  const z = $('fiche'), n = ARBRE.find((x) => x.id === selection), t = talent(S, n);
  z.textContent = '';
  const texte = el('span', 'desc');
  texte.append(el('b', '', t.fiche.nom + (n.type === 'forge' ? ' · niveau ' + t.niv + (t.max === Infinity ? '' : '/' + t.max) : '')), el('small', '', t.fiche.texte));
  z.append(icone(iconeDe(n, t)), texte);
  if (!t.ouvert) z.append(el('em', '', 'D\'abord : ' + t.manque));
  else if (t.prix !== null) {
    const b = el('button', 'achat', (t.niv ? 'Améliorer' : 'Débloquer') + ' · ' + nombre(t.prix));
    b.disabled = S.or < t.prix;
    b.onclick = () => { if (acheter(S, n)) { Son.jouer('evolution'); atelier(); } };
    z.append(b);
  } else if (n.type === 'familier') {
    const abord = S.familier === n.id;
    const b = el('button', 'achat', abord ? 'Retirer' : 'Embarquer');
    b.onclick = () => { S.familier = abord ? null : n.id; atelier(); };
    z.append(b);
  } else z.append(el('em', '', 'Acquis ✓'));
}

// Avant chaque sortie : une relique parmi trois.
function choisirRelique(gardien) {
  const z = $('choix'); z.textContent = '';
  const tas = [...RELIQUES];
  for (let i = 0; i < 3; i++) {
    const r = tas.splice(Math.floor(Math.random() * tas.length), 1)[0];
    const b = el('button', 'relique');
    b.append(icone(r.ic, 64), el('b', '', r.nom), el('small', '', r.texte));
    b.onclick = () => partir(r.id, gardien);
    z.append(b);
  }
  ecran('reliques');
}

function partir(relique, gardien) {
  M = nouvelleExpedition(S, relique, gardien);
  dimensionner();
  if (mobile) M.st.gant *= 1.5; // le doigt est moins précis que la souris
  doigts.clear(); geste = null; $('pauseBtn').textContent = 'II';
  choisi = M.ordre[0]; // on commence toujours par la première case
  fond = peindreFond(M.region); centrer(); touches.clear(); souris = null; ecran(null); barreTroupe(); pause = false;
  Son.musique(gardien ? 'gardien' : M.region.musique);
}

function bilan() {
  const m = M; sauver(); ecran('bilan');
  $('bilanTitre').textContent = m.victoire ? m.region.gardien.nom + ' est vaincu !' : 'Retour au port';
  $('bilanTxt').textContent = '+' + nombre(m.gain) + ' pièces · ' + EVOLUTIONS[m.evolution].nom + (m.victoire ? ' · Niveau ' + (m.region.niveau + 2) + ' ouvert' : '') + (aReclamer(S) ? ' · Quête à récupérer !' : '');
  if (m.victoire) S.niveau = m.region.niveau + 1;
  sauver();
}

function ecranVers(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * VUE.l / r.width, y: (e.clientY - r.top) * VUE.h / r.height };
}
const surMini = (p) => M.phase !== 'rot' && p.x >= MINI.x && p.y >= MINI.y && p.x <= MINI.x + MINI.l && p.y <= MINI.y + MINI.h;
const monde = (p) => ({ x: p.x + cam.x, y: p.y + cam.y });
// Souris : survol pour ramasser, clic pour débarquer.
// Doigt : glisser pour ramasser, toucher bref pour débarquer, deux doigts pour déplacer la vue.
const doigts = new Map();
let geste = null;
cv.addEventListener('pointermove', (e) => {
  if (!M) return;
  const p = ecranVers(e), avantP = doigts.get(e.pointerId);
  if (avantP) doigts.set(e.pointerId, p);
  if (doigts.size > 1) { if (avantP && !pause) placerCam(cam.x - (p.x - avantP.x) / doigts.size, cam.y - (p.y - avantP.y) / doigts.size); souris = null; return; }
  if (e.pointerType !== 'mouse' && (!avantP || (geste && geste.minicarte))) return;
  if (geste && Math.hypot(p.x - geste.x, p.y - geste.y) > 14 * zoom) geste.glisse = true;
  souris = p; M.gant = surMini(p) ? { x: -999, y: -999 } : monde(p);
});
cv.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') souris = null; });
cv.addEventListener('pointerdown', (e) => {
  if (!M || pause) return;
  const p = ecranVers(e), doigt = e.pointerType !== 'mouse';
  if (doigt) {
    cv.setPointerCapture(e.pointerId); doigts.set(e.pointerId, p);
    if (doigts.size > 1) { if (geste) geste.glisse = true; return; }
  }
  if (surMini(p)) {
    geste = doigt ? { x: p.x, y: p.y, t: e.timeStamp, minicarte: true } : null;
    return placerCam((p.x - MINI.x) / MINI.l * LARG - VUE.l / 2, (p.y - MINI.y) / MINI.h * HAUT - VUE.h / 2);
  }
  souris = p; M.gant = monde(p);
  if (doigt) geste = { x: p.x, y: p.y, t: e.timeStamp };
  else larguer(M, choisi, M.gant.x, M.gant.y);
});
function leverDoigt(e) {
  if (!doigts.delete(e.pointerId)) return;
  if (doigts.size) return;
  if (M && !pause && e.type === 'pointerup' && geste && !geste.glisse && !geste.minicarte && e.timeStamp - geste.t < 350) larguer(M, choisi, geste.x + cam.x, geste.y + cam.y);
  geste = null; souris = null;
}
cv.addEventListener('pointerup', leverDoigt);
cv.addEventListener('pointercancel', leverDoigt);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
const DIRECTIONS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
addEventListener('keyup', (e) => touches.delete(e.code));
addEventListener('blur', () => touches.clear());
// Déplacement : ZQSD / WASD (touches physiques), flèches, ou souris au bord de l'écran.
function bougerCam(dt) {
  if (M.phase === 'rot') return placerCam(cam.x + (COFFRE.x - VUE.l / 2 - cam.x) * dt * 8, cam.y + (COFFRE.y - VUE.h / 2 - cam.y) * dt * 8);
  let dx = 0, dy = 0;
  for (const k of touches) { dx += DIRECTIONS[k][0]; dy += DIRECTIONS[k][1]; }
  if (souris && !surMini(souris)) {
    const bord = (mobile ? 36 : 24) * zoom;
    if (souris.x < bord) dx--; else if (souris.x > VUE.l - bord) dx++;
    if (souris.y < bord) dy--; else if (souris.y > VUE.h - bord) dy++;
  }
  if (!dx && !dy) return;
  placerCam(cam.x + Math.sign(dx) * 700 * dt, cam.y + Math.sign(dy) * 700 * dt);
  if (souris) M.gant = monde(souris);
}
addEventListener('keydown', (e) => {
  if (!M || M.phase === 'fini') return;
  if (DIRECTIONS[e.code]) { e.preventDefault(); touches.add(e.code); }
  else if (e.code === 'Space') { e.preventDefault(); if (!pause) langue(M); }
  else if (e.code === 'Escape') pause = !pause;
  else if (/^[0-9]$/.test(e.key)) { const k = herosPossedes()[(Number(e.key) + 9) % 10]; if (k) { choisi = k; barreTroupe(); } }
});
$('langue').onclick = (e) => { e.target.blur(); if (M) langue(M); };
$('pauseBtn').onclick = (e) => { pause = !pause; e.target.textContent = pause ? '▶' : 'II'; };
$('jouer').onclick = () => { Son.reprendre(); atelier(); };
$('sortir').onclick = () => choisirRelique(false);
$('defi').onclick = () => choisirRelique(true);
$('retour').onclick = atelier;
$('ongletTalents').onclick = () => { onglet = 'talents'; atelier(); };
$('ongletQuetes').onclick = () => { onglet = 'quetes'; atelier(); };
$('ongletCartes').onclick = () => { onglet = 'cartes'; atelier(); };
$('loupe').onclick = () => { $('loupe').hidden = true; };
$('muet').onclick = (e) => { Son.basculer(); e.target.textContent = Son.muet ? 'Son coupé' : 'Son activé'; };
$('effacer').onclick = () => { if (confirm('Effacer la sauvegarde ?')) { S = sauvegardeNeuve(); sauver(); accueil(); } };

let avant = performance.now();
function boucle(t) {
  const dt = Math.min(0.05, (t - avant) / 1000); avant = t;
  g.font = (mobile ? 24 : 20) + 'px "Jersey 10", monospace'; g.textAlign = 'center';
  if (M && M.phase !== 'fini' && !pause) {
    bougerCam(dt);
    avancer(M, dt);
    M.evenements.splice(0).forEach((e) => Son.jouer(e));
    majHud();
    if (M.phase === 'fini') bilan();
  }
  dessiner();
  if (pause) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, VUE.l, VUE.h); g.fillStyle = '#fff'; g.fillText(mobile ? 'PAUSE' : 'PAUSE — Échap pour reprendre', VUE.l / 2, VUE.h / 2); }
  requestAnimationFrame(boucle);
}
Promise.all(Object.values(images).map((i) => i.decode())).then(() => { dimensionner(); accueil(); requestAnimationFrame(boucle); });
