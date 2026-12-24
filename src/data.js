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
  gabier: { nom: 'Gabier', tuile: D(98), degats: 11, cadence: 0.4, portee: 28, vitesse: 250, zone: 22, prix: 8000, texte: 'L\'acrobate des voiles : court et frappe à toute allure.' },
  artificier: { nom: 'Artificier', tuile: D(88), degats: 34, cadence: 2.2, portee: 210, vitesse: 80, tir: '#ff8a3d', zone: 95, prix: 20000, texte: 'Lance des barils de poudre qui soufflent toute une meute.' },
  vaudou: { nom: 'Sorcière vaudou', tuile: D(99), degats: 30, cadence: 1.1, portee: 220, vitesse: 100, tir: '#c58bff', zone: 55, gel: 0.5, prix: 90000, texte: 'Malédictions de zone qui figent les monstres.' },
  quartier: { nom: 'Quartier-maître', tuile: D(97), degats: 60, cadence: 0.8, portee: 34, vitesse: 140, zone: 46, butin: 0.25, prix: 250000, texte: 'Il tient les comptes : gros dégâts et 25 % d\'or en plus.' },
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
    monstres: [A.squelette, A.zombie, A.croco], gardien: { nom: 'Vieux Croco', tuile: A.croco, pv: 10000, prime: 800, onde: 7, renforts: 3, vitesse: 26 }, musique: 'expedition' },
  { nom: 'Anse des Noyés', sable: '#c9b98f', herbe: '#4f8a6a', mer: '#256a7a', palmiers: 24, pv: 8, or: 2.5,
    monstres: [A.noye, A.chapeau, A.plante], gardien: { nom: 'La Dévoreuse', tuile: A.plante, pv: 400000, prime: 7000, onde: 8, renforts: 6, vitesse: 14 }, musique: 'expedition-2' },
  { nom: 'Récif du Perroquet', sable: '#e6b48a', herbe: '#3f9a70', mer: '#1f7f9a', palmiers: 60, pv: 45, or: 6,
    monstres: [A.borgne, A.mousquet, A.croco], gardien: { nom: 'Coco le Terrible', tuile: A.perroquet, pv: 10000000, prime: 45000, onde: 9, renforts: 2, vitesse: 70 }, musique: 'expedition' },
  { nom: 'Île du Crâne', sable: '#9a8a80', herbe: '#5a4a52', mer: '#27405e', palmiers: 14, pv: 260, or: 14,
    monstres: [A.chapeau, A.mousquet, A.plante], gardien: { nom: 'Barbe d\'Or', tuile: A.barbe, pv: 200000000, prime: 300000, onde: 5, renforts: 4, vitesse: 34 }, musique: 'expedition-2' },
];

// Les niveaux sont sans fin : les quatre îles reviennent en boucle, de plus en plus dures.
const CROISSANCE = { pv: 2.2, or: 3.5, gardien: 2.4, prime: 3.5 };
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

// Talents à niveaux ajoutés à la forge. Le rang (1 à 5) fixe le prix et le gardien à battre avant.
const RANGS = [null, { base: 200, palier: 0 }, { base: 2500, palier: 0 }, { base: 40000, palier: 1 }, { base: 800000, palier: 2 }, { base: 20000000, palier: 3 }];
const plus = (id, nom, texte, rang, max, ic, x = 2.3) => FORGE.push({ id, nom, texte, base: RANGS[rang].base, x, max, ic, rang });

// Armement
plus('portee', 'Longues lames', '+8 % de portée des pirates', 2, 5, D(104));
plus('ricochet', 'Ricochet', '+8 % de chances de toucher un second monstre', 3, 4, I(5, 4));
plus('critmult', 'Mitraille', 'Les coups critiques font +0,4× de plus', 3, 5, I(1, 4));
plus('achever', 'Coup de grâce', 'Achève les monstres sous 3 % de vie de plus', 4, 4, D(105));
plus('jambes', 'Pied marin', '+8 % de vitesse de déplacement des pirates', 2, 5, D(101));
plus('charge', 'Cri d\'abordage', '+25 % de vitesse d\'attaque pendant les 5 premières secondes, par niveau', 3, 4, I(6, 2));
plus('chasseur', 'Harpon', '+20 % de dégâts contre les gardiens', 2, 8, D(131), 2);
plus('sangfroid', 'Sang-froid', 'Pirates assommés 20 % moins longtemps', 3, 4, D(102));
plus('contrefeu', 'Contre-feu', 'Les ondes des gardiens sont 12 % plus espacées', 4, 4, I(4, 5));
plus('vieuxloup', 'Vieux loups de mer', '+1 pirate à débarquer', 4, 3, D(87), 3);
plus('souffle', 'Renfort de cale', 'Un pirate de réserve arrive en cours d\'expédition, de plus en plus vite', 5, 3, D(86), 3);
// Butin
plus('persistance', 'Pièces lourdes', 'Les pièces restent 2 s de plus au sol', 2, 5, I(7, 4));
plus('aimant', 'Aimant de quille', 'Les pièces proches glissent vers ton pointeur', 3, 4, D(130));
plus('contrats', 'Lettre de course', '+15 % sur les primes de quêtes', 2, 5, D(127));
plus('interets', 'Part du capitaine', '+4 % sur tout l\'or rapporté', 3, 8, I(6, 3), 2);
plus('chanceor', 'Carte jaunie', 'Monstres en or plus fréquents', 2, 5, D(89));
plus('lingots', 'Lingots', 'Les monstres en or valent 25 % de plus', 3, 4, D(90));
plus('jackpot', 'Doublon maudit', '+3 % de chances qu\'un monstre lâche le triple', 4, 5, D(114));
plus('primes', 'Avis de recherche', '+20 % de prime des gardiens', 3, 5, D(126));
plus('abordage', 'Grappins', '+8 monstres au débarquement', 2, 4, D(119));
plus('appats', 'Appâts', '+10 monstres à la fois sur l\'île', 3, 4, D(115));
plus('horloge', 'Sablier retourné', 'Chaque 40 monstres : +1 s (un de plus par niveau)', 4, 3, I(5, 3));
plus('rabais', 'Marchandage', '-4 % sur les talents à niveaux', 2, 5, D(128));
// Le coffre
plus('estomac', 'Estomac sans fond', 'L\'Appétit peut monter 0,2× plus haut', 1, 5, D(89), 2.1);
plus('gourmand', 'Gourmandise', 'L\'Appétit monte 20 % plus vite', 2, 5, D(115));
plus('memoire', 'Rumination', 'L\'Appétit retombe 0,4 s plus tard', 3, 4, D(116));
plus('digestion', 'Bile dorée', 'Le Grand Rot rapporte +8 %', 2, 8, D(114), 2);
plus('rotlong', 'Long souffle', 'Le Grand Rot dure 1 s de plus', 3, 4, I(3, 3));
plus('rotpres', 'Rot poli', 'Les pièces du Rot retombent 8 % plus près', 3, 4, D(101));
plus('lest', 'Fond de cale', 'Les pièces oubliées valent 5 points de plus', 4, 4, D(63));
plus('machoire', 'Mâchoire d\'acier', 'Le coffre évolue avec 8 % d\'or en moins', 2, 5, D(92));
plus('dorure', 'Dorures', '+6 % au multiplicateur du coffre', 3, 6, D(91), 2.2);
plus('reserve', 'Magot de départ', 'Le coffre démarre chaque sortie avec de l\'or dans le ventre', 4, 5, D(90));
plus('ventouse', 'Ventouse', '+15 % de portée de la Langue', 2, 5, I(2, 4));
plus('salive', 'Salive dorée', 'Les pièces prises par la Langue valent 8 % de plus', 3, 4, D(116));

// Deux talents par pirate : la force, puis sa spécialité.
const SPECIALITES = {
  mousse: ['Grands moulinets', 'Zone de frappe du Mousse +15 %', 1],
  vigie: ['Double tir', '+20 % de chances que la Vigie tire deux fois', 2],
  bosco: ['Coup de sifflet', 'Le Bosco accélère ses voisins de 8 % de plus, sur une plus grande distance', 3],
  chirurgien: ['Remontant', 'Les pirates près du Chirurgien frappent 10 % plus fort', 3],
  canonnier: ['Gros calibre', 'Zone des boulets +20 %', 3],
  charpentier: ['Manche léger', 'Le Charpentier frappe 15 % plus vite', 4],
  cuisinier: ['Bonne soupe', 'Ses victimes lâchent 10 % d\'or en plus', 4],
  second: ['Duelliste', 'Le Second frappe et court 12 % plus vite', 4],
  gabier: ['Voltige', 'Le Gabier a 12 % de critiques en plus', 4],
  artificier: ['Poudre noire', 'Zone des barils +15 %', 4],
  vaudou: ['Poupée de cire', 'Les gardiens touchés subissent 8 % de dégâts en plus', 5],
  quartier: ['Grand livre', 'Ses victimes lâchent 15 % d\'or en plus', 5],
};
const RANG_PIRATE = { mousse: 1, vigie: 1, bosco: 2, chirurgien: 3, canonnier: 3, charpentier: 4, cuisinier: 4, second: 5, gabier: 3, artificier: 4, vaudou: 5, quartier: 5 };
for (const [k, [nom, texte, rang]] of Object.entries(SPECIALITES)) {
  plus('fo_' + k, 'Entraînement : ' + HEROS[k].nom, '+30 % de dégâts pour ' + HEROS[k].nom, RANG_PIRATE[k], 5, HEROS[k].tuile, 2.1);
  plus('sp_' + k, nom, texte, Math.min(5, Math.max(rang, RANG_PIRATE[k] + 1)), 3, HEROS[k].tuile, 2.6);
}

// Deux talents par animal (ils n'agissent que si l'animal est à bord).
const DRESSAGE = {
  perroquet: [['Ailes vives', 'Le Perroquet vole 25 % plus vite', 4], ['Serres larges', 'Il attrape aussi les pièces voisines', 3]],
  croco: [['Dents aiguisées', 'Morsure du Crocodile +35 %', 5], ['Mâchoire large', 'Il mord plus large et plus souvent', 3]],
  singe: [['Doigts agiles', 'Le Singe fait lâcher 8 % d\'or en plus', 5], ['Œil malin', 'Le Singe attire les monstres en or', 3]],
  tortue: [['Grande carapace', '+2 s d\'expédition avec la Tortue', 4], ['Rempart', 'Les gardiens se soignent 25 % de moins', 3]],
  crabe: [['Pinces habiles', 'Avec le Crabe, les pièces oubliées valent 5 points de plus', 4], ['Ramasse-miettes', 'Le Crabe avale tout seul des pièces au sol', 3]],
  requin: [['Triple rangée', 'Morsure du Requin +35 %', 5], ['Frénésie', 'Le Requin attaque 0,8 s plus tôt', 4]],
};
const RANG_ANIMAL = { perroquet: 2, croco: 3, singe: 3, tortue: 4, crabe: 4, requin: 5 };
for (const [k, [a, b]] of Object.entries(DRESSAGE)) {
  plus('d1_' + k, a[0], a[1], RANG_ANIMAL[k], a[2], FAMILIERS[k].tuile, 2.1);
  plus('d2_' + k, b[0], b[1], Math.min(5, RANG_ANIMAL[k] + 1), b[2], FAMILIERS[k].tuile, 2.6);
}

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

// ---------- L'arbre des talents : la barre du navire ----------
// Une roue à 8 rayons de 50 talents : 9 cercles à l'intérieur de la roue, puis 6 talents sur la poignée.
// Les « grands » talents (pirates, animaux, forge) sont répartis parmi de petits talents à un seul achat.
const ANNEAUX = [1, 2, 3, 4, 5, 6, 7, 8, 8], POIGNEE = 6;
const RAYONS = [130, 200, 270, 340, 410, 480, 550, 620, 690], JANTE = 752, RAYONS_POIGNEE = [820, 880, 940, 1000, 1060, 1120];
const PRIX_ANNEAU = [60, 200, 700, 3000, 15000, 90000, 700000, 6000000, 60000000];
const PRIX_POIGNEE = [5e8, 3e9, 2e10, 1.5e11, 1e12, 8e12];
const PALIER_ANNEAU = [0, 0, 0, 0, 1, 1, 2, 2, 3];

// Petits bonus : [nom, texte, valeur, icône]. Ils s'additionnent.
const BONUS = {
  degats: ['Fil du sabre', '+2 % de dégâts', 0.02, I(0, 3)],
  cadence: ['Bras vif', '+0,8 % de vitesse d\'attaque', 0.008, I(5, 5)],
  vitesse: ['Jambe agile', '+1 % de vitesse des pirates', 0.01, I(4, 3)],
  portee: ['Allonge', '+0,8 % de portée des pirates', 0.008, D(103)],
  critique: ['Œil de lynx', '+0,25 % de coups critiques', 0.0025, I(0, 4)],
  critMult: ['Lame de fond', 'Les critiques font +0,03× de plus', 0.03, I(1, 4)],
  chasseur: ['Pointe de harpon', '+2 % de dégâts contre les gardiens', 0.02, D(131)],
  sangfroid: ['Nerfs d\'acier', 'Pirates assommés 1 % moins longtemps', 0.01, D(102)],
  duree: ['Grain de sable', '+0,15 s d\'expédition', 0.15, I(3, 3)],
  monstres: ['Coup de cloche', '+0,8 % de monstres', 0.008, I(4, 2)],
  valeur: ['Pièce polie', '+1,5 % de valeur des pièces', 0.015, I(6, 3)],
  interets: ['Petite part', '+0,6 % sur tout l\'or rapporté', 0.006, D(127)],
  gant: ['Doigts crochus', '+0,8 % de rayon de ramassage', 0.008, I(3, 4)],
  langueP: ['Bout de langue', '+1 % de portée de la Langue', 0.01, D(92)],
  viePiece: ['Or lourd', 'Les pièces restent 0,15 s de plus', 0.15, I(7, 4)],
  dore: ['Paillette', 'Monstres en or un peu plus fréquents', 0.0004, D(89)],
  valeurDore: ['Or fin', 'Les monstres en or valent 2 % de plus', 0.02, D(90)],
  prime: ['Affiche', '+1,5 % de prime des gardiens', 0.015, D(126)],
  contrats: ['Sceau', '+1 % sur les primes de quêtes', 0.01, D(128)],
  appetit: ['Grignotage', '+1 % de montée de l\'Appétit', 0.01, D(115)],
  appetitMax: ['Panse', 'L\'Appétit monte 0,01× plus haut', 0.01, D(116)],
  rot: ['Renvoi', 'Le Grand Rot rapporte +0,8 %', 0.008, D(114)],
  dorure: ['Feuille d\'or', '+0,5 % au multiplicateur du coffre', 0.005, D(91)],
  butin: ['Poches percées', 'Les monstres lâchent +1 % d\'or', 0.01, D(63)],
  dressage: ['Friandise', '+2 % de dégâts des animaux', 0.02, I(6, 5)],
};

// Les 8 rayons de la roue, dans le sens des aiguilles d'une montre en partant du haut.
const RAYONS_NOMS = ['Armement', 'Abordage', 'Le coffre', 'Trésor', 'Butin', 'Animaux', 'Officiers', 'Équipage'];
const pirates = (...liste) => liste.flatMap((k) => [k, 'fo_' + k, 'sp_' + k]);
const GRANDS = {
  'Armement': [['lames', 'troupe', 'elan', 'critique', 'critmult', 'portee', 'jambes', 'ricochet', 'achever', 'vieuxloup'], ['degats', 'cadence', 'portee', 'critique', 'critMult']],
  'Abordage': [['meute', 'chasseur', 'abordage', 'charge', 'sangfroid', 'appats', 'primes', 'contrefeu', 'souffle'], ['chasseur', 'monstres', 'prime', 'degats', 'sangfroid']],
  'Le coffre': [['estomac', 'gourmand', 'digestion', 'machoire', 'memoire', 'rotlong', 'rotpres', 'dorure', 'lest', 'reserve'], ['appetit', 'appetitMax', 'rot', 'dorure']],
  'Trésor': [['chanceor', 'contrats', 'rabais', 'interets', 'lingots', 'jackpot'], ['interets', 'dore', 'valeurDore', 'contrats', 'butin']],
  'Butin': [['gant', 'valeur', 'sablier', 'persistance', 'ventouse', 'langue', 'aimant', 'salive', 'horloge'], ['valeur', 'gant', 'duree', 'langueP', 'viePiece']],
  'Animaux': [['cale', ...['perroquet', 'croco', 'singe', 'tortue', 'crabe', 'requin'].flatMap((k) => [k, 'd1_' + k, 'd2_' + k])], ['dressage', 'butin', 'valeur', 'duree']],
  'Officiers': [pirates('charpentier', 'gabier', 'artificier', 'second', 'vaudou', 'quartier'), ['degats', 'vitesse', 'critique', 'cadence']],
  'Équipage': [pirates('mousse', 'vigie', 'bosco', 'canonnier', 'chirurgien', 'cuisinier'), ['degats', 'cadence', 'vitesse', 'sangfroid']],
};

const ARBRE = [{ id: 'barre', type: 'barre', nom: 'La barre du navire', texte: 'Le moyeu de la roue : le début de l\'aventure.', ic: I(7, 3), r: 0, a: 0 }];
const ROMAIN = (n) => ['X', 'IX', 'V', 'IV', 'I'].reduce((s, r, i) => { const v = [10, 9, 5, 4, 1][i]; while (n >= v) { s += r; n -= v; } return s; }, '');
RAYONS_NOMS.forEach((branche, sens) => {
  const [grands, petits] = GRANDS[branche], axe = -Math.PI / 2 + sens * Math.PI / 4;
  const interieur = ANNEAUX.reduce((s, x) => s + x, 0);
  // les grands talents sont espacés régulièrement entre le moyeu et la jante
  const places = new Map(grands.map((id, i) => [Math.floor(i * interieur / grands.length), id]));
  const vus = {};
  const petit = (k, rang, prix, force) => {
    const [nom, texte, valeur, ic] = BONUS[k];
    vus[k] = (vus[k] || 0) + 1;
    const id = 'm' + sens + '_' + rang;
    FORGE.push({ id, nom: (force > 1 ? 'Maîtrise : ' : '') + nom + ' ' + ROMAIN(vus[k]), texte: force > 1 ? texte + ' (triplé)' : texte, base: prix, x: 1, max: 1, ic, effet: k, valeur: valeur * force });
    return id;
  };
  let rang = 0, avant = [{ id: 'barre', a: axe }], libre = 0;
  ANNEAUX.forEach((combien, k) => {
    const ici = [];
    for (let i = 0; i < combien; i++, rang++) {
      const a = axe + ((i + 0.5) / combien - 0.5) * (Math.PI / 4) * (k ? 0.9 : 0);
      const parent = avant.reduce((m, p) => (Math.abs(p.a - a) < Math.abs(m.a - a) ? p : m)).id;
      const grand = places.get(rang);
      const n = { id: grand || petit(petits[libre++ % petits.length], rang, PRIX_ANNEAU[k], 1), parent, branche, r: RAYONS[k], a, grand: !!grand };
      n.type = grand === 'cale' ? 'cale' : grand && HEROS[grand] ? 'equipage' : grand && FAMILIERS[grand] ? 'familier' : 'forge';
      // certains talents demandent aussi un autre talent précis (le pirate avant son entraînement...)
      if (grand && /^(fo|sp|d1|d2)_/.test(grand)) n.besoin = grand.replace(/^fo_|^d1_/, '').replace(/^sp_/, 'fo_').replace(/^d2_/, 'd1_');
      if (n.type === 'familier') n.besoin = 'cale';
      const fiche = n.type === 'forge' && FORGE.find((f) => f.id === n.id);
      n.palier = Math.max(PALIER_ANNEAU[k], fiche && fiche.rang ? RANGS[fiche.rang].palier : 0);
      if (n.type === 'cale') Object.assign(n, { nom: 'La cale aux bêtes', texte: 'Permet d\'embarquer des animaux de bord.', prix: 250, ic: I(6, 5) });
      ARBRE.push(n); ici.push({ id: n.id, a });
    }
    avant = ici;
  });
  let parent = avant.reduce((m, p) => (Math.abs(p.a - axe) < Math.abs(m.a - axe) ? p : m)).id;
  for (let i = 0; i < POIGNEE; i++, rang++) {
    const id = petit(petits[i % petits.length], rang, PRIX_POIGNEE[i], 3);
    ARBRE.push({ id, type: 'forge', parent, branche, r: RAYONS_POIGNEE[i], a: axe, palier: 3 + i });
    parent = id;
  }
});
