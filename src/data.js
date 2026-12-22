// Données d'équilibrage du Coffre Glouton. Tuiles : [feuille, numéro].
'use strict';
const D = (n) => ['donjon', n], C = (n) => ['creatures', n], I = (col, lig) => ['icones', lig * 8 + col];

// Planches animées : taille d'une case et [ligne, nombre d'images] au repos, en marche et à l'attaque.
const anim = (f, c, h, repos, marche, attaque) => ({ f, c, h, repos, marche, attaque });
const squelette = (f) => anim(f, 16, 16, [0, 2], [2, 4], [1, 5]);
const A = {
  bretteur: anim('player-sheet', 20, 20, [0, 2], [3, 4], [1, 5]),
  squelette: squelette('skeleton-sheet_0'), chapeau: squelette('skeleton_with_hat-sheet'), mousquet: squelette('skeleton_with_musket-sheet'),
  zombie: squelette('zombie-sheet'), borgne: squelette('zombie_eyepatch-sheet'), noye: squelette('blue_zombie-sheet'),
  croco: anim('crocodile-sheet', 32, 16, [0, 2], [2, 4], [1, 4]),
  plante: anim('pirhanna_plant-sheet', 24, 24, [1, 2, 2], [1, 2, 2], [1, 2, 2]),
  perroquet: anim('parrot_miniboss-sheet', 16, 16, [0, 2], [1, 6], [1, 6]),
  barbe: anim('goldbeard-sheet', 32, 32, [0, 2], [2, 4], [1, 6]),
};

const EVOLUTIONS = [
  { nom: 'Coffre de bois', seuil: 0, mult: 1, couleur: '#c98a4b' },
  { nom: 'Coffre ferré', seuil: 150, mult: 1.4, couleur: '#aeb8c8' },
  { nom: 'Coffre doré', seuil: 900, mult: 2, couleur: '#ffd34d' },
  { nom: 'Coffre de cristal', seuil: 5000, mult: 2.8, couleur: '#7fe8ff' },
  { nom: 'Coffre abyssal', seuil: 25000, mult: 4, couleur: '#c58bff' },
];

// L'équipage, avec les postes qu'on trouvait à bord d'un navire pirate.
const HEROS = {
  mousse: { nom: 'Mousse', tuile: D(85), degats: 5, cadence: 0.65, portee: 30, vitesse: 150, zone: 26, prix: 0, texte: 'La jeune recrue : frappe tout autour de lui.' },
  vigie: { nom: 'Vigie', tuile: D(112), degats: 4, cadence: 0.8, portee: 240, vitesse: 100, tir: '#f4e3b0', prix: 120, texte: 'L\'œil du mât : tire de très loin.' },
  bosco: { nom: 'Bosco', tuile: D(109), degats: 7, cadence: 0.8, portee: 30, vitesse: 135, zone: 30, rythme: true, prix: 400, texte: 'Maître d\'équipage : les pirates proches frappent 25 % plus vite.' },
  canonnier: { nom: 'Canonnier', tuile: D(87), degats: 6, cadence: 1.4, portee: 180, vitesse: 85, tir: '#2b2b33', zone: 60, gel: 0.5, prix: 900, texte: 'Boulet de zone qui sonne et ralentit.' },
  chirurgien: { nom: 'Chirurgien', tuile: D(100), degats: 4, cadence: 0.9, portee: 170, vitesse: 105, tir: '#8fe6c0', soin: true, prix: 1800, texte: 'Remet sur pied les pirates assommés autour de lui.' },
  charpentier: { nom: 'Charpentier', tuile: D(111), degats: 24, cadence: 1.3, portee: 32, vitesse: 110, zone: 40, prix: 3500, texte: 'Grands coups de hache, lents et lourds.' },
  cuisinier: { nom: 'Cuisinier', tuile: D(86), degats: 9, cadence: 1.1, portee: 30, vitesse: 115, butin: 0.3, prix: 6000, texte: 'Ses victimes lâchent 30 % d\'or en plus.' },
  second: { nom: 'Second', tuile: A.bretteur, degats: 22, cadence: 0.55, portee: 34, vitesse: 175, zone: 34, prix: 30000, texte: 'Le bras droit du capitaine : rapide et redoutable.' },
};

// Animaux de bord : un seul équipé à la fois.
const FAMILIERS = {
  perroquet: { nom: 'Perroquet', tuile: A.perroquet, prix: 400, texte: 'Vole chercher les pièces et te les rapporte.' },
  croco: { nom: 'Crocodile', tuile: C(148), prix: 1500, texte: 'Croque le monstre le plus proche de ton pointeur.' },
  singe: { nom: 'Singe', tuile: C(168), prix: 2000, texte: 'Chaparde : tous les monstres lâchent 20 % d\'or en plus.' },
  tortue: { nom: 'Tortue', tuile: C(149), prix: 5000, texte: 'Carapace : ton équipage n\'est plus assommé, +5 s d\'expédition.' },
  crabe: { nom: 'Crabe', tuile: C(145), prix: 8000, texte: 'Après le Grand Rot, les pièces oubliées valent 75 % au lieu de 40 %.' },
  requin: { nom: 'Requin', tuile: C(173), prix: 20000, texte: 'Jaillit toutes les 6 s sur la plus grosse meute.' },
};

const REGIONS = [
  { nom: 'Plage aux Palmes', sable: '#e8c98a', herbe: '#6fae5a', mer: '#2f86a6', palmiers: 46, pv: 1, or: 1,
    monstres: [A.squelette, A.zombie, A.croco], gardien: { nom: 'Vieux Croco', tuile: A.croco, pv: 6000, prime: 800, onde: 7, renforts: 3, vitesse: 26 }, musique: 'expedition' },
  { nom: 'Anse des Noyés', sable: '#c9b98f', herbe: '#4f8a6a', mer: '#256a7a', palmiers: 24, pv: 5, or: 2.5,
    monstres: [A.noye, A.chapeau, A.plante], gardien: { nom: 'La Dévoreuse', tuile: A.plante, pv: 120000, prime: 7000, onde: 8, renforts: 6, vitesse: 14 }, musique: 'expedition-2' },
  { nom: 'Récif du Perroquet', sable: '#e6b48a', herbe: '#3f9a70', mer: '#1f7f9a', palmiers: 60, pv: 28, or: 6,
    monstres: [A.borgne, A.mousquet, A.croco], gardien: { nom: 'Coco le Terrible', tuile: A.perroquet, pv: 1100000, prime: 45000, onde: 9, renforts: 2, vitesse: 70 }, musique: 'expedition' },
  { nom: 'Île du Crâne', sable: '#9a8a80', herbe: '#5a4a52', mer: '#27405e', palmiers: 14, pv: 140, or: 14,
    monstres: [A.chapeau, A.mousquet, A.plante], gardien: { nom: 'Barbe d\'Or', tuile: A.barbe, pv: 5000000, prime: 300000, onde: 5, renforts: 4, vitesse: 34 }, musique: 'expedition-2' },
];

// Les niveaux sont sans fin : les quatre îles reviennent en boucle, de plus en plus dures.
const CROISSANCE = { pv: 2, or: 4, gardien: 2.2, prime: 4 };
const ROMAINS = ['', '', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];
function infosNiveau(n) {
  const ile = REGIONS[n % REGIONS.length], fin = REGIONS[REGIONS.length - 1], tour = Math.floor(n / REGIONS.length) + 1;
  const loin = n - (REGIONS.length - 1), dur = (base, k) => base * Math.pow(k, loin);
  const g = loin <= 0 ? ile.gardien : { pv: dur(fin.gardien.pv, CROISSANCE.gardien), prime: dur(fin.gardien.prime, CROISSANCE.prime) };
  return {
    ...ile, niveau: n, pv: loin <= 0 ? ile.pv : dur(fin.pv, CROISSANCE.pv), or: loin <= 0 ? ile.or : dur(fin.or, CROISSANCE.or),
    gardien: { ...ile.gardien, pv: g.pv, prime: g.prime, nom: ile.gardien.nom + (ROMAINS[tour] ?? ' ' + tour) },
  };
}

// Les trois rôles de monstres, dans l'ordre des listes ci-dessus.
const ROLES = [
  { pv: 8, or: 2, vitesse: 34, poids: 6, taille: 2 },
  { pv: 6, or: 3, vitesse: 62, poids: 3, taille: 2 },
  { pv: 28, or: 8, vitesse: 20, poids: 2, taille: 2.6 },
];

// Forge : prix = base * croissance^niveau.
const FORGE = [
  { id: 'lames', nom: 'Sabres affûtés', texte: '+25 % de dégâts', base: 30, x: 1.55, max: Infinity, ic: I(0, 3) },
  { id: 'elan', nom: 'Bottes de pont', texte: '+8 % de vitesse d\'attaque', base: 60, x: 1.7, max: 15, ic: I(4, 3) },
  { id: 'troupe', nom: 'Recrutement', texte: '+1 pirate à débarquer', base: 80, x: 2.6, max: 9, ic: I(7, 3) },
  { id: 'sablier', nom: 'Marée basse', texte: '+3 s d\'expédition', base: 70, x: 1.9, max: 10, ic: I(3, 3) },
  { id: 'meute', nom: 'Corne de brume', texte: '+10 % de monstres', base: 90, x: 1.8, max: 12, ic: I(4, 2) },
  { id: 'valeur', nom: 'Balance du receleur', texte: '+15 % de valeur des pièces', base: 100, x: 1.75, max: Infinity, ic: I(6, 3) },
  { id: 'gant', nom: 'Grand crochet', texte: '+12 % de rayon de ramassage', base: 40, x: 1.8, max: 10, ic: I(3, 4) },
  { id: 'langue', nom: 'Langue agile', texte: '-1 s de recharge de la Langue', base: 150, x: 2, max: 6, ic: D(92) },
  { id: 'critique', nom: 'Poudre fine', texte: '+5 % de coups critiques (×3)', base: 200, x: 1.9, max: 10, ic: I(0, 4) },
];

// Reliques : on en choisit une parmi trois avant chaque expédition.
const RELIQUES = [
  { id: 'faim', nom: 'Faim de loup', texte: 'L\'Appétit monte deux fois plus vite', ic: D(92) },
  { id: 'aimant', nom: 'Boussole aimantée', texte: 'Rayon de ramassage +60 %', ic: I(5, 4) },
  { id: 'rage', nom: 'Tonneau de rhum', texte: 'Dégâts +50 %', ic: I(3, 4) },
  { id: 'horde', nom: 'Pavillon noir', texte: 'Deux fois plus de monstres, plus fragiles', ic: I(7, 3) },
  { id: 'dore', nom: 'Carte au trésor', texte: 'Des monstres en or apparaissent souvent', ic: I(6, 3) },
  { id: 'temps', nom: 'Montre fêlée', texte: '+10 s, mais dégâts -15 %', ic: I(3, 3) },
  { id: 'rot', nom: 'Sel digestif', texte: 'Le Grand Rot rapporte +35 %', ic: D(114) },
  { id: 'vif', nom: 'Plume', texte: 'Héros 35 % plus rapides', ic: I(4, 3) },
  { id: 'gros', nom: 'Loupe d\'avare', texte: 'Pièces +30 %, mais elles disparaissent vite', ic: I(4, 2) },
];

// Arbre des talents : [colonne, ligne] sur la grille, et le talent qu'il faut avoir avant.
const BRANCHES = [['Équipage', 1.6, 0.2], ['Armement', 7.9, 0], ['Butin', 3.6, 5], ['Animaux', 10, 0.2]];
const ARBRE = [{ id: 'barre', type: 'barre', col: 6, lig: 2.5, nom: 'La barre du navire', texte: 'Le début de l\'aventure.', ic: I(7, 3) }];
const noeud = (type, id, parent, col, lig, conditions) => ARBRE.push({ type, id, parent, col, lig, ...conditions });
noeud('equipage', 'mousse', 'barre', 5, 2.5);
noeud('equipage', 'vigie', 'mousse', 4, 1.5);
noeud('equipage', 'chirurgien', 'vigie', 3, 1, { palier: 1 });
noeud('equipage', 'bosco', 'mousse', 4, 3);
noeud('equipage', 'canonnier', 'bosco', 3, 2.5, { palier: 1 });
noeud('equipage', 'charpentier', 'canonnier', 2, 2.5, { palier: 2 });
noeud('equipage', 'second', 'charpentier', 1, 2.5, { palier: 3 });
noeud('equipage', 'cuisinier', 'bosco', 3, 4, { palier: 2 });
noeud('forge', 'lames', 'barre', 6, 1.5);
noeud('forge', 'troupe', 'lames', 7, 1, { req: 2 });
noeud('forge', 'elan', 'lames', 6, 0.5, { req: 3 });
noeud('forge', 'critique', 'elan', 5, 0, { req: 3, palier: 1 });
noeud('forge', 'gant', 'barre', 6, 3.5);
noeud('forge', 'valeur', 'gant', 6, 4.5, { req: 2 });
noeud('forge', 'sablier', 'valeur', 5, 5, { req: 2 });
noeud('forge', 'langue', 'valeur', 7, 5, { req: 3, palier: 1 });
noeud('forge', 'meute', 'gant', 7, 4, { req: 2 });
ARBRE.push({ id: 'cale', type: 'cale', parent: 'barre', col: 8, lig: 2.5, nom: 'La cale aux bêtes', texte: 'Permet d\'embarquer des animaux de bord.', prix: 250, ic: I(6, 5) });
noeud('familier', 'perroquet', 'cale', 9, 1.5);
noeud('familier', 'tortue', 'perroquet', 10, 1, { palier: 1 });
noeud('familier', 'croco', 'cale', 9, 2.5);
noeud('familier', 'requin', 'croco', 10, 2.5, { palier: 3 });
noeud('familier', 'singe', 'cale', 9, 3.5);
noeud('familier', 'crabe', 'singe', 10, 4, { palier: 2 });
