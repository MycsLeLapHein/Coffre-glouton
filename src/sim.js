// Logique d'une expédition, sans aucun accès au navigateur (testable avec Node).
'use strict';
const LARG = 1920, HAUT = 1152, COFFRE = { x: LARG / 2, y: HAUT / 2 };
const ILE = { rx: 860, ry: 490 };
// Ramène un point sur l'île (une ellipse centrée sur le coffre).
function surIle(o) {
  const dx = (o.x - COFFRE.x) / ILE.rx, dy = (o.y - COFFRE.y) / ILE.ry, d = Math.hypot(dx, dy);
  if (d <= 1) return false;
  o.x = COFFRE.x + dx / d * ILE.rx; o.y = COFFRE.y + dy / d * ILE.ry;
  return true;
}

function sauvegardeNeuve() {
  return { v: 1, or: 0, forge: {}, heros: { mousse: true }, cale: false, familiers: {}, familier: null, niveau: 0, debloque: 0, sorties: 0, record: 0, quetes: null };
}

// Les anciennes sauvegardes gardent leurs pirates sous les nouveaux noms.
function migrer(s) {
  const noms = { ecuyer: 'mousse', chasseuse: 'vigie', sorcier: 'canonnier', nain: 'cuisinier' };
  s.heros = Object.fromEntries(Object.entries(s.heros).map(([k, v]) => [noms[k] || k, v]));
  if (s.region !== undefined) { // anciennes sauvegardes : 4 îles seulement
    s.debloque = Math.max(s.debloque, ...(s.vaincus || []).map((v) => v + 1), 0);
    s.niveau = s.region;
    delete s.region; delete s.vaincus;
  }
  return s;
}

// Un talent : possédé ? accessible ? à quel prix ?
const FICHES = new Map(FORGE.map((f) => [f.id, f])), CASES = new Map(ARBRE.map((n) => [n.id, n]));
const ficheDe = (n) => (n.type === 'forge' ? FICHES.get(n.id) : n.type === 'equipage' ? HEROS[n.id] : n.type === 'familier' ? FAMILIERS[n.id] : n);
const acquis = (s, n) => (n.type === 'barre' ? 1 : n.type === 'forge' ? niveau(s, n.id) : n.type === 'cale' ? +s.cale : n.type === 'equipage' ? +!!s.heros[n.id] : +!!s.familiers[n.id]);
function talent(s, n) {
  const f = n.type === 'forge' && FICHES.get(n.id);
  const fiche = ficheDe(n), niv = acquis(s, n), max = f ? f.max : 1;
  let manque = null; // ce qu'il reste à faire avant de pouvoir le débloquer
  const bloque = [n.parent, n.besoin].map((id) => id && CASES.get(id)).find((p) => p && !acquis(s, p));
  if (bloque) manque = ficheDe(bloque).nom;
  else if (n.palier && s.debloque < n.palier) manque = 'vaincre le gardien du niveau ' + n.palier;
  const ouvert = niv > 0 || !manque;
  const prix = niv >= max ? null : f ? prixForge(s, f) : fiche.prix;
  return { fiche, niv, max, ouvert, prix, manque };
}

function acheter(s, n) {
  const t = talent(s, n);
  if (!t.ouvert || t.prix === null || s.or < t.prix) return false;
  s.or -= t.prix;
  if (n.type === 'forge') s.forge[n.id] = t.niv + 1;
  else if (n.type === 'cale') s.cale = true;
  else if (n.type === 'equipage') s.heros[n.id] = true;
  else { s.familiers[n.id] = true; if (!s.familier) s.familier = n.id; }
  return true;
}

const niveau = (s, id) => s.forge[id] || 0;
const prixForge = (s, f) => Math.round(f.base * Math.pow(f.x, niveau(s, f.id)) * (1 - 0.04 * niveau(s, 'rabais')));

function stats(s, relique) {
  const n = (id) => niveau(s, id), a = (id) => relique === id;
  const pet = s.familier, avec = (nom, id) => (pet === nom ? n(id) : 0); // le dressage n'agit que si l'animal est à bord
  const petits = {}; // somme des petits talents, par effet
  for (const id in s.forge) { const f = FICHES.get(id); if (f && f.effet && s.forge[id]) petits[f.effet] = (petits[f.effet] || 0) + f.valeur; }
  const b = (k) => petits[k] || 0;
  return {
    dressage: 1 + b('dressage'), contrats: 1 + b('contrats'),
    n, // niveaux des talents, pour les effets propres à un pirate ou un animal
    degats: Math.pow(1.25, n('lames')) * (1 + b('degats')) * (a('rage') ? 1.5 : 1) * (a('temps') ? 0.85 : 1),
    cadence: 1 + 0.08 * n('elan') + b('cadence'),
    troupe: 3 + n('troupe') + n('vieuxloup'),
    duree: 30 + 3 * n('sablier') + b('duree') + (a('temps') ? 10 : 0) + (pet === 'tortue' ? 5 + 2 * n('d1_tortue') : 0),
    monstres: (1 + 0.10 * n('meute') + b('monstres')) * (a('horde') ? 2 : 1),
    pvMonstres: a('horde') ? 0.7 : 1,
    valeur: (1 + 0.15 * n('valeur') + b('valeur')) * (a('gros') ? 1.3 : 1),
    gant: 34 * (1 + 0.12 * n('gant') + b('gant')) * (a('aimant') ? 1.6 : 1),
    langue: 12 - n('langue'),
    porteeLangue: 210 * (1 + 0.15 * n('ventouse') + b('langueP')),
    salive: 1 + 0.08 * n('salive'),
    critique: 0.05 * n('critique') + b('critique'),
    critMult: 3 + 0.4 * n('critmult') + b('critMult'),
    portee: 1 + 0.08 * n('portee') + b('portee'),
    vitesse: (a('vif') ? 1.35 : 1) * (1 + 0.08 * n('jambes') + b('vitesse')),
    charge: 0.25 * n('charge'),
    chasseur: 1 + 0.2 * n('chasseur') + b('chasseur'),
    achever: 0.03 * n('achever'),
    ricochet: 0.08 * n('ricochet'),
    etourdi: 1.6 * Math.max(0, 1 - 0.2 * n('sangfroid') - b('sangfroid')),
    onde: 1 + 0.12 * n('contrefeu'),
    viePiece: (a('gros') ? 6 : 12) + 2 * n('persistance') + b('viePiece'),
    aimant: n('aimant'),
    appetit: (a('faim') ? 2 : 1) * (1 + 0.2 * n('gourmand') + b('appetit')),
    appetitMax: 1 + 0.2 * n('estomac') + b('appetitMax'),
    chaine: 1.2 + 0.4 * n('memoire'),
    rot: (a('rot') ? 1.35 : 1) * (1 + 0.08 * n('digestion') + b('rot')),
    dureeRot: 7 + n('rotlong'),
    zoneRot: 1 - 0.08 * n('rotpres'),
    evolution: 1 - 0.08 * n('machoire'),
    dorure: 1 + 0.06 * n('dorure') + b('dorure'),
    familier: pet,
    butin: (pet === 'singe' ? 0.2 + 0.08 * n('d1_singe') : 0) + b('butin'),
    reste: Math.min(1, (pet === 'crabe' ? 0.75 + 0.05 * n('d1_crabe') : 0.4) + 0.05 * n('lest')),
    dore: (a('dore') ? 0.06 : 0.012) + 0.004 * n('chanceor') + 0.005 * avec('singe', 'd2_singe') + b('dore'),
    valeurDore: 12 * (1 + 0.25 * n('lingots') + b('valeurDore')),
    jackpot: 0.03 * n('jackpot'),
    prime: 1 + 0.2 * n('primes') + b('prime'),
    interets: 1 + 0.04 * n('interets') + b('interets'),
  };
}

function nouvelleExpedition(s, relique, combatGardien, alea = Math.random) {
  const region = infosNiveau(s.niveau), st = stats(s, relique);
  const m = {
    s, st, region, alea, boss: null, phase: 'combat', t: 0,
    temps: combatGardien ? 45 : st.duree,
    pet: st.familier ? { type: st.familier, x: COFFRE.x + 60, y: COFFRE.y, recharge: 3, porte: 0 } : null,
    heros: [], monstres: [], pieces: [], tirs: [], effets: [], textes: [],
    contenu: 0, evolution: 0, appetit: 0, chaine: 0, recharge: 0, spawn: 0,
    restants: st.troupe, gant: { x: -999, y: -999 }, evenements: [], gain: 0, victoire: false,
    stats: { tues: 0, dores: 0, langue: 0 },
    zoneRot: { rx: 330, ry: 200 }, // où retombent les pièces du Grand Rot (l'affichage l'ajuste à l'écran)
    horloge: 0, souffle: 0,
    // chaque case de l'équipage a sa propre réserve : au moins un pirate chacune, le reste réparti à tour de rôle
    ordre: Object.keys(HEROS).filter((k) => s.heros[k]), quota: {},
  };
  m.restants = Math.max(st.troupe, m.ordre.length);
  for (let i = 0; i < m.restants; i++) { const k = m.ordre[i % m.ordre.length]; m.quota[k] = (m.quota[k] || 0) + 1; }
  m.contenu = 40 * st.n('reserve') * region.or;
  if (combatGardien) {
    const g = region.gardien;
    m.boss = { x: COFFRE.x, y: COFFRE.y - 200, pv: g.pv, max: g.pv, or: g.prime * st.prime, vitesse: g.vitesse, rythme: g.onde, renforts: g.renforts, taille: 5, tuile: g.tuile, boss: true, lent: 0, touche: 0, faim: 3, onde: 6 };
    m.monstres.push(m.boss);
  } else {
    for (let i = 0; i < 30 + 8 * st.n('abordage'); i++) apparition(m);
  }
  return m;
}

function apparition(m, role, pos) {
  const a = m.alea;
  if (role === undefined) {
    let r = a() * 11; role = r < ROLES[0].poids ? 0 : r < ROLES[0].poids + ROLES[1].poids ? 1 : 2;
  }
  const R = ROLES[role], dore = !m.boss && a() < m.st.dore;
  const pv = R.pv * m.region.pv * m.st.pvMonstres * (dore ? 1.5 : 1);
  // au hasard sur l'île, mais pas collé au coffre
  const ang = a() * 6.28, ray = 0.2 + 0.78 * Math.sqrt(a());
  m.monstres.push({
    x: pos ? pos.x : COFFRE.x + Math.cos(ang) * ILE.rx * ray, y: pos ? pos.y : COFFRE.y + Math.sin(ang) * ILE.ry * ray,
    pv, max: pv, or: R.or * m.region.or * (dore ? m.st.valeurDore : 1),
    vitesse: R.vitesse * (dore ? 2.2 : 1), taille: R.taille, tuile: m.region.monstres[role],
    dore, cap: a() * 6.28, lent: 0, touche: 0,
  });
}

function larguer(m, type, x, y) {
  if (m.phase !== 'combat' || !m.quota[type]) return false;
  const p = { x, y };
  surIle(p);
  m.restants--; m.quota[type]--;
  m.heros.push({ type, x: p.x, y: p.y, recharge: 0.2, stun: 0, frappe: 0 });
  m.evenements.push('largage');
  return true;
}

// La case d'où part le prochain pirate : celle choisie, sinon la suivante qui n'est pas vide.
function caseSuivante(m, choisi) {
  const d = Math.max(0, m.ordre.indexOf(choisi));
  for (let i = 0; i < m.ordre.length; i++) { const k = m.ordre[(d + i) % m.ordre.length]; if (m.quota[k]) return k; }
  return choisi;
}

function lacherPieces(m, x, y, valeur) {
  valeur = Math.max(1, Math.round(valeur * m.st.valeur));
  if (m.st.jackpot && m.alea() < m.st.jackpot) valeur *= 3;
  const n = Math.min(10, Math.max(1, Math.round(Math.sqrt(valeur / m.region.or))));
  for (let i = 0; i < n; i++) {
    const ang = m.alea() * 6.28, f = 30 + m.alea() * 80;
    m.pieces.push({ x, y, vx: Math.cos(ang) * f, vy: Math.sin(ang) * f, v: valeur / n, vie: m.st.viePiece, vol: 0 });
  }
}

function blesser(m, e, degats, butin, rebond) {
  if (e.pv <= 0) return;
  const crit = m.alea() < m.st.critique;
  const d = degats * (crit ? m.st.critMult : 1) * (e.boss ? m.st.chasseur * (e.maudit ? 1 + 0.08 * m.st.n('sp_vaudou') : 1) : 1);
  e.pv -= d; e.touche = 0.12;
  m.textes.push({ x: e.x, y: e.y - 16, t: Math.ceil(d), c: crit ? '#ffd34d' : '#fff', vie: 0.6 });
  if (!rebond && m.st.ricochet && m.alea() < m.st.ricochet) {
    const autre = m.monstres.find((o) => o !== e && o.pv > 0 && Math.hypot(o.x - e.x, o.y - e.y) < 120);
    if (autre) blesser(m, autre, degats / 2, butin, true);
  }
  if (e.pv > (e.boss ? 0 : e.max * m.st.achever)) return;
  e.pv = 0;
  m.effets.push({ x: e.x, y: e.y, r: 18 * e.taille / 2, c: '#fff', vie: 0.25, max: 0.25 });
  lacherPieces(m, e.x, e.y, e.or * (1 + (butin || 0) + m.st.butin));
  m.evenements.push('mort');
  m.stats.tues++; if (e.dore) m.stats.dores++;
  // Sablier retourné : du temps gagné tous les 40 monstres
  if (m.phase === 'combat' && !m.boss && m.stats.tues % 40 === 0 && m.horloge < m.st.n('horloge')) { m.horloge++; m.temps += 1; }
  if (e.boss) { m.victoire = true; m.temps = Math.min(m.temps, 0.8); }
}

function majHeros(m, h, dt) {
  const H = HEROS[h.type], n = m.st.n, sp = n('sp_' + h.type);
  h.frappe = Math.max(0, h.frappe - dt);
  h.marche = false;
  if (h.stun > 0) { h.stun -= dt; return; }
  const porteeRythme = 140 + 30 * n('sp_bosco');
  const rythme = m.heros.some((o) => o !== h && HEROS[o.type].rythme && Math.hypot(o.x - h.x, o.y - h.y) < porteeRythme);
  const vif = h.type === 'second' ? 1 + 0.12 * sp : 1;
  let cadence = m.st.cadence * vif * (rythme ? 1.25 + 0.08 * n('sp_bosco') : 1) * (m.t < 5 ? 1 + m.st.charge : 1);
  if (h.type === 'charpentier') cadence *= 1 + 0.15 * sp;
  h.recharge -= dt * cadence;
  if (H.soin) for (const o of m.heros) if (Math.hypot(o.x - h.x, o.y - h.y) < 160) o.stun = 0;
  let cible = null, dmin = Infinity;
  for (const e of m.monstres) {
    const d = Math.hypot(e.x - h.x, e.y - h.y) - e.taille * 7;
    if (d < dmin && e.pv > 0) { dmin = d; cible = e; }
  }
  if (!cible) return;
  if (dmin > H.portee * m.st.portee) {
    const d = Math.hypot(cible.x - h.x, cible.y - h.y) || 1, v = H.vitesse * m.st.vitesse * vif * dt;
    h.marche = true; h.gauche = cible.x < h.x;
    h.x += (cible.x - h.x) / d * v; h.y += (cible.y - h.y) / d * v;
  } else if (h.recharge <= 0) {
    h.recharge = H.cadence; h.frappe = 0.3; h.gauche = cible.x < h.x;
    if (H.tir) {
      m.tirs.push({ x: h.x, y: h.y, cible, h: H, qui: h, v: 420 });
      if (h.type === 'vigie' && m.alea() < 0.2 * sp) m.tirs.push({ x: h.x, y: h.y - 12, cible, h: H, qui: h, v: 340 });
    } else frapper(m, H, h, cible, h);
  }
}

// Ce que les talents ajoutent aux coups d'un pirate donné.
function frapper(m, H, origine, cible, qui) {
  const n = m.st.n, type = qui.type, sp = n('sp_' + type);
  const remontant = n('sp_chirurgien') && m.heros.some((o) => o !== qui && HEROS[o.type].soin && Math.hypot(o.x - qui.x, o.y - qui.y) < 160);
  const deg = H.degats * m.st.degats * (1 + 0.3 * n('fo_' + type)) * (remontant ? 1 + 0.1 * n('sp_chirurgien') : 1) * (type === 'gabier' && m.alea() < 0.12 * sp ? m.st.critMult : 1);
  const butin = (H.butin || 0) + (type === 'cuisinier' ? 0.1 * sp : type === 'quartier' ? 0.15 * sp : 0);
  const zone = H.zone && H.zone * (1 + (type === 'mousse' || type === 'artificier' ? 0.15 * sp : type === 'canonnier' ? 0.2 * sp : 0));
  if (type === 'vaudou') cible.maudit = true;
  if (!zone) return blesser(m, cible, deg, butin);
  const centre = H.tir ? cible : origine;
  m.effets.push({ x: centre.x, y: centre.y, r: zone + 8, c: H.tir || '#ffffff', vie: 0.2, max: 0.2 });
  for (const e of m.monstres) {
    if (e === cible || Math.hypot(e.x - centre.x, e.y - centre.y) <= zone + e.taille * 6) {
      if (H.gel && !e.boss) e.lent = 1.5;
      blesser(m, e, deg, butin);
    }
  }
}

function majGardien(m, b, dt) {
  b.faim -= dt; b.onde -= dt;
  // Il gobe les pièces restées au sol à sa portée et se soigne : il faut les ramasser avant lui.
  if (b.faim <= 0) {
    b.faim = 4;
    let soin = 0;
    m.pieces = m.pieces.filter((p) => {
      if (!p.vol && Math.hypot(p.x - b.x, p.y - b.y) < 140) { soin += b.max * 0.006; return false; }
      return true;
    });
    if (soin) {
      soin = Math.min(soin, b.max * 0.08) * (m.st.familier === 'tortue' ? 1 - 0.25 * m.st.n('d2_tortue') : 1); b.pv = Math.min(b.max, b.pv + soin);
      m.textes.push({ x: b.x, y: b.y - 50, t: 'MIAM +' + Math.round(soin), c: '#7dff8a', vie: 1.2 });
    }
  }
  // Onde de choc annoncée : les héros proches sont assommés.
  if (b.onde <= 0) {
    b.onde = b.rythme * m.st.onde;
    for (const h of m.heros) if (Math.hypot(h.x - b.x, h.y - b.y) < 120) h.stun = m.st.familier === 'tortue' ? 0 : m.st.etourdi;
    m.effets.push({ x: b.x, y: b.y, r: 120, c: '#ff6a4d', vie: 0.4, max: 0.4 });
    for (let i = 0; i < b.renforts; i++) apparition(m, i % 2, { x: b.x + (i - b.renforts / 2) * 50, y: b.y + 50 });
  }
}

function mordre(m, centre, rayon, degats, couleur) {
  m.effets.push({ x: centre.x, y: centre.y, r: rayon, c: couleur, vie: 0.35, max: 0.35 });
  for (const e of m.monstres) if (Math.hypot(e.x - centre.x, e.y - centre.y) <= rayon + e.taille * 6) blesser(m, e, degats);
}

const allerVers = (o, but, vitesse, dt) => {
  const d = Math.hypot(but.x - o.x, but.y - o.y), pas = Math.min(d, vitesse * dt);
  if (d > 0) { o.gauche = but.x < o.x; o.x += (but.x - o.x) / d * pas; o.y += (but.y - o.y) / d * pas; }
  return d - pas;
};

function majFamilier(m, dt) {
  const p = m.pet, gant = m.gant.x > 0 ? m.gant : COFFRE, pres = { x: gant.x + 40, y: gant.y + 20 };
  p.recharge -= dt;
  const n = m.st.n;
  if (p.type === 'perroquet') {
    // il va chercher la pièce libre la plus proche de lui, puis la rapporte au gant
    let cible = null, dmin = 420;
    for (const c of m.pieces) { const d = Math.hypot(c.x - p.x, c.y - p.y); if (!c.vol && d < dmin) { dmin = d; cible = c; } }
    const v = 1 + 0.25 * n('d1_perroquet');
    if (!cible) allerVers(p, pres, 260 * v, dt);
    else if (allerVers(p, cible, 420 * v, dt) < 8) {
      ramasser(m, cible);
      const r = 30 * n('d2_perroquet');
      if (r) for (const c of m.pieces) if (Math.hypot(c.x - p.x, c.y - p.y) < r) ramasser(m, c);
    }
  } else if (p.type === 'croco' && m.phase === 'combat') {
    let cible = null, dmin = 260;
    for (const e of m.monstres) { const d = Math.hypot(e.x - gant.x, e.y - gant.y); if (d < dmin) { dmin = d; cible = e; } }
    if (!cible) allerVers(p, pres, 220, dt);
    else if (allerVers(p, cible, 260, dt) < 30 && p.recharge <= 0) {
      p.recharge = 1.2 - 0.15 * n('d2_croco');
      mordre(m, cible, 30 + 14 * n('d2_croco'), 9 * m.st.degats * m.st.dressage * (1 + 0.35 * n('d1_croco')), '#7fe06a');
    }
  } else if (p.type === 'requin' && m.phase === 'combat') {
    allerVers(p, pres, 240, dt);
    if (p.recharge <= 0 && m.monstres.length) {
      p.recharge = 6 - 0.8 * n('d2_requin');
      const voisins = (e) => m.monstres.filter((o) => Math.hypot(o.x - e.x, o.y - e.y) < 110).length;
      const cible = m.monstres.reduce((a, b) => (voisins(b) > voisins(a) ? b : a));
      p.x = cible.x; p.y = cible.y; p.saute = 0.7;
      mordre(m, cible, 110, 25 * m.st.degats * m.st.dressage * (1 + 0.35 * n('d1_requin')), '#7fd8ff');
    }
  } else {
    allerVers(p, pres, p.type === 'tortue' ? 150 : 260, dt);
    // Ramasse-miettes : le crabe avale de temps en temps des pièces n'importe où
    if (p.type === 'crabe' && n('d2_crabe') && p.recharge <= 0) {
      p.recharge = 1;
      let k = 2 * n('d2_crabe');
      for (const c of m.pieces) if (k > 0 && !c.vol) { ramasser(m, c); k--; }
    }
  }
  p.saute = Math.max(0, (p.saute || 0) - dt);
}

function ramasser(m, p) { if (!p.vol) p.vol = 1; }

function avaler(m, p) {
  if (m.phase === 'rot') { m.gain += p.v * m.st.rot; m.evenements.push('piece'); return; }
  m.chaine = m.st.chaine;
  m.appetit = Math.min(m.st.appetitMax, m.appetit + 0.012 * m.st.appetit);
  m.contenu += p.v * (1 + m.appetit);
  m.evenements.push('piece');
  const suivant = EVOLUTIONS[m.evolution + 1];
  if (suivant && m.contenu >= suivant.seuil * m.st.evolution) {
    m.evolution++; m.evenements.push('evolution');
    m.textes.push({ x: COFFRE.x, y: COFFRE.y - 70, t: suivant.nom + ' ! ×' + suivant.mult, c: suivant.couleur, vie: 2 });
  }
}

function langue(m) {
  if (m.recharge > 0 || m.phase === 'fini') return false;
  m.recharge = m.st.langue;
  m.stats.langue++;
  for (const p of m.pieces) if (!p.vol && Math.hypot(p.x - m.gant.x, p.y - m.gant.y) < m.st.porteeLangue) { p.v *= m.st.salive; ramasser(m, p); }
  m.effets.push({ x: m.gant.x, y: m.gant.y, r: m.st.porteeLangue, c: '#ff6f91', vie: 0.35, max: 0.35 });
  m.evenements.push('langue');
  return true;
}

function commencerRot(m) {
  m.phase = 'rot'; m.temps = m.st.dureeRot; m.monstres = []; m.tirs = []; m.heros = []; m.boss = null;
  m.pieces = [];
  const total = m.contenu * EVOLUTIONS[m.evolution].mult * m.st.dorure;
  m.totalRot = total;
  const n = total > 0 ? Math.min(140, 12 + Math.round(Math.sqrt(total))) : 0;
  for (let i = 0; i < n; i++) {
    // les pièces restent autour du coffre : 2,12 convertit la distance voulue en vitesse de départ (frottement du Rot)
    const ang = m.alea() * 6.28, r = (0.2 + 0.8 * Math.sqrt(m.alea())) * 2.12 * m.st.zoneRot;
    m.pieces.push({ x: COFFRE.x, y: COFFRE.y, vx: Math.cos(ang) * r * m.zoneRot.rx, vy: Math.sin(ang) * r * m.zoneRot.ry, v: total / n, vie: 99, vol: 0 });
  }
  m.evenements.push('rot');
}

// Les pièces non rattrapées pendant le Rot sont rendues à 40 %.
function terminer(m) {
  for (const p of m.pieces) m.gain += p.v * m.st.reste;
  m.pieces = [];
  m.phase = 'fini';
  const s = m.s;
  m.gain = Math.round(m.gain * m.st.interets);
  s.or += m.gain; s.sorties++; s.record = Math.max(s.record, m.gain);
  if (m.victoire) s.debloque = Math.max(s.debloque, m.region.niveau + 1);
  majQuetes(s, m);
}

// ---------- Quêtes ----------
// L'histoire suit la progression ; les contrats se renouvellent sans fin.
const HISTOIRE = [
  { texte: 'Lève l\'ancre une première fois', prime: 40, etat: (s) => [s.sorties, 1] },
  { texte: 'Débloque la Vigie', prime: 80, etat: (s) => [+!!s.heros.vigie, 1] },
  { texte: 'Affûte les sabres au niveau 3', prime: 120, etat: (s) => [niveau(s, 'lames'), 3] },
  { texte: 'Vaincs Vieux Croco (niveau 1)', prime: 400, etat: (s) => [Math.min(1, s.debloque), 1] },
  { texte: 'Ouvre la cale aux bêtes', prime: 300, etat: (s) => [+s.cale, 1] },
  { texte: 'Embarque un animal', prime: 600, etat: (s) => [+!!s.familier, 1] },
  { texte: 'Vaincs le gardien du niveau 2', prime: 2000, etat: (s) => [Math.min(2, s.debloque), 2] },
  { texte: 'Réunis 5 pirates dans l\'équipage', prime: 3000, etat: (s) => [Object.keys(s.heros).length, 5] },
];
function histoire(s) {
  const e = quetes(s).histoire;
  if (e < HISTOIRE.length) { const q = HISTOIRE[e], [fait, but] = q.etat(s); return { texte: q.texte, prime: q.prime, fait: Math.min(fait, but), but }; }
  const n = 3 + e - HISTOIRE.length;
  return { texte: 'Vaincs le gardien du niveau ' + n, prime: Math.round(infosNiveau(n - 1).gardien.prime / 2), fait: +(s.debloque >= n), but: 1 };
}

const CONTRATS = {
  tuer: { texte: (b) => 'Élimine ' + b + ' monstres', but: (s, k) => Math.min(500, 80 + 30 * k), gain: (m) => m.stats.tues },
  butin: { texte: (b) => 'Rapporte ' + b + ' pièces d\'or au total', but: (s) => Math.round(1200 * infosNiveau(s.debloque).or), gain: (m) => m.gain },
  exploit: { texte: (b) => 'Rapporte ' + b + ' pièces en une seule sortie', but: (s) => Math.round(600 * infosNiveau(s.debloque).or), gain: (m) => m.gain, unique: true },
  sorties: { texte: (b) => 'Termine ' + b + ' expéditions', but: () => 3, gain: () => 1 },
  langue: { texte: (b) => 'Utilise la Langue ' + b + ' fois', but: () => 6, gain: (m) => m.stats.langue },
  dores: { texte: (b) => 'Attrape ' + b + ' monstres en or', but: () => 3, gain: (m) => m.stats.dores },
};
function nouveauContrat(s) {
  const q = s.quetes, pris = q.contrats.map((c) => c.type);
  const libres = Object.keys(CONTRATS).filter((t) => !pris.includes(t));
  const type = libres[q.tirage++ % libres.length], k = q.faits[type] || 0;
  return { type, but: CONTRATS[type].but(s, k), fait: 0, prime: Math.round(150 * infosNiveau(s.debloque).or * (1 + 0.1 * q.finis)) };
}
function quetes(s) {
  if (!s.quetes) {
    s.quetes = { histoire: 0, contrats: [], faits: {}, finis: 0, tirage: 0 };
    while (s.quetes.contrats.length < 3) s.quetes.contrats.push(nouveauContrat(s));
  }
  return s.quetes;
}
function majQuetes(s, m) {
  for (const c of quetes(s).contrats) {
    const def = CONTRATS[c.type], g = def.gain(m);
    c.fait = Math.min(c.but, def.unique ? Math.max(c.fait, g) : c.fait + g);
  }
}
const texteContrat = (c, format) => CONTRATS[c.type].texte(format(c.but));
const primeQuete = (s, c) => Math.round(c.prime * (1 + 0.15 * niveau(s, 'contrats') + Object.keys(s.forge).reduce((t, id) => t + (FICHES.get(id)?.effet === 'contrats' ? FICHES.get(id).valeur : 0), 0)));
// i = -1 pour l'histoire, sinon le numéro du contrat.
function reclamer(s, i) {
  const q = quetes(s), c = i < 0 ? histoire(s) : q.contrats[i];
  if (c.fait < c.but) return false;
  s.or += primeQuete(s, c);
  if (i < 0) q.histoire++;
  else { q.finis++; q.faits[c.type] = (q.faits[c.type] || 0) + 1; q.contrats[i] = nouveauContrat(s); }
  return true;
}
const aReclamer = (s) => [histoire(s), ...quetes(s).contrats].filter((c) => c.fait >= c.but).length;

function avancer(m, dt) {
  if (m.phase === 'fini') return;
  m.t += dt; m.temps -= dt;
  m.recharge = Math.max(0, m.recharge - dt);
  m.chaine -= dt;
  if (m.phase === 'combat' && m.st.n('souffle')) {
    m.souffle += dt;
    if (m.souffle >= 16 - 3 * m.st.n('souffle')) { m.souffle = 0; m.restants++; m.quota[m.ordre[0]]++; }
  }
  if (m.chaine <= 0) m.appetit = Math.max(0, m.appetit - dt * 0.5);

  if (m.phase === 'combat') {
    m.spawn -= dt;
    if (m.spawn <= 0 && !m.boss && m.monstres.length < 90 + 10 * m.st.n('appats')) { apparition(m); m.spawn = 0.28 / m.st.monstres; }
    for (const e of m.monstres) {
      e.touche = Math.max(0, e.touche - dt); e.lent = Math.max(0, e.lent - dt);
      const v = e.vitesse * (e.lent > 0 ? 0.5 : 1) * dt;
      if (e.boss) {
        e.cap = m.t * 0.5; e.x += Math.cos(e.cap) * v; e.y += Math.sin(e.cap * 1.7) * v;
        majGardien(m, e, dt);
      } else {
        // ils errent, avec un net penchant pour le coffre
        if (m.alea() < dt * 0.8) e.cap = m.alea() < 0.45 ? Math.atan2(COFFRE.y - e.y, COFFRE.x - e.x) : m.alea() * 6.28;
        e.x += Math.cos(e.cap) * v; e.y += Math.sin(e.cap) * v;
        if (surIle(e)) e.cap = Math.atan2(COFFRE.y - e.y, COFFRE.x - e.x);
      }
    }
    for (const h of m.heros) majHeros(m, h, dt);
    for (const t of m.tirs) {
      const dx = t.cible.x - t.x, dy = t.cible.y - t.y, d = Math.hypot(dx, dy), pas = t.v * dt;
      if (d <= pas) { t.fini = true; if (t.cible.pv > 0) frapper(m, t.h, t, t.cible, t.qui); }
      else { t.x += dx / d * pas; t.y += dy / d * pas; }
    }
    m.tirs = m.tirs.filter((t) => !t.fini);
    m.monstres = m.monstres.filter((e) => e.pv > 0);
  }

  if (m.pet) majFamilier(m, dt);

  for (const p of m.pieces) {
    if (p.vol) {
      p.vol += dt * 3;
      const k = Math.min(1, dt * (4 + p.vol * 4));
      p.x += (COFFRE.x - p.x) * k; p.y += (COFFRE.y - p.y) * k;
      if (Math.hypot(COFFRE.x - p.x, COFFRE.y - p.y) < 14) { p.pris = true; avaler(m, p); }
    } else {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (m.st.aimant) {
        const dx = m.gant.x - p.x, dy = m.gant.y - p.y, d = Math.hypot(dx, dy);
        if (d < m.st.gant + 35 * m.st.aimant && d > 1) { p.x += dx / d * 60 * m.st.aimant * dt; p.y += dy / d * 60 * m.st.aimant * dt; }
      }
      const frein = Math.pow(m.phase === 'rot' ? 0.12 : 0.02, dt); p.vx *= frein; p.vy *= frein;
      if (surIle(p)) { p.vx = -p.vx * 0.5; p.vy = -p.vy * 0.5; }
      if (m.phase === 'combat') p.vie -= dt;
      if (Math.hypot(p.x - m.gant.x, p.y - m.gant.y) < m.st.gant) ramasser(m, p);
    }
  }
  m.pieces = m.pieces.filter((p) => !p.pris && p.vie > 0);
  for (const f of m.effets) f.vie -= dt;
  m.effets = m.effets.filter((f) => f.vie > 0);
  for (const t of m.textes) { t.vie -= dt; t.y -= 22 * dt; }
  m.textes = m.textes.filter((t) => t.vie > 0).slice(-40);

  if (m.temps <= 0) { if (m.phase === 'combat') commencerRot(m); else terminer(m); }
}

if (typeof module !== 'undefined') module.exports = { caseSuivante, primeQuete, quetes, reclamer, histoire, aReclamer, talent, acheter, sauvegardeNeuve, nouvelleExpedition, avancer, larguer, langue, prixForge, niveau };
