// Mode hors ligne : réseau d'abord (les mises à jour arrivent tout de suite), copie locale sinon.
const CACHE = 'coffre-glouton';
const FICHIERS = [
  './', 'index.html', 'style.css', 'manifest.webmanifest',
  'assets/icones/apple-180.png',
  'assets/icones/icone-192.png',
  'assets/icones/icone-32.png',
  'assets/icones/icone-512.png',
  'assets/icones/masque-512.png',
  'assets/img/creatures.png',
  'assets/img/donjon.png',
  'assets/img/pirate/blue_zombie-sheet.png',
  'assets/img/pirate/crocodile-sheet.png',
  'assets/img/pirate/goldbeard-sheet.png',
  'assets/img/pirate/icon_sheet.png',
  'assets/img/pirate/navire.png',
  'assets/img/pirate/palmier.png',
  'assets/img/pirate/parrot_miniboss-sheet.png',
  'assets/img/pirate/piece.png',
  'assets/img/pirate/pile.png',
  'assets/img/pirate/pirhanna_plant-sheet.png',
  'assets/img/pirate/player-sheet.png',
  'assets/img/pirate/skeleton-sheet_0.png',
  'assets/img/pirate/skeleton_with_hat-sheet.png',
  'assets/img/pirate/skeleton_with_musket-sheet.png',
  'assets/img/pirate/tileset_v6.png',
  'assets/img/pirate/zombie-sheet.png',
  'assets/img/pirate/zombie_eyepatch-sheet.png',
  'assets/musique/accueil.mp3',
  'assets/musique/expedition-2.mp3',
  'assets/musique/expedition.mp3',
  'assets/musique/gardien.mp3',
  'assets/musique/port.mp3',
  'src/audio.js',
  'src/data.js',
  'src/installer.js',
  'src/maj.js',
  'src/version.js',
  'src/main.js',
  'src/sim.js',
];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// La musique est lue par morceaux (Range) : hors ligne, on découpe la copie complète.
async function morceau(requete, reponse) {
  const plage = /bytes=(\d+)-(\d*)/.exec(requete.headers.get('range') || '');
  if (!plage) return reponse;
  const tout = await reponse.arrayBuffer(), debut = +plage[1], fin = plage[2] ? +plage[2] : tout.byteLength - 1;
  return new Response(tout.slice(debut, fin + 1), { status: 206, headers: {
    'Content-Type': reponse.headers.get('Content-Type') || 'audio/mpeg',
    'Content-Range': `bytes ${debut}-${fin}/${tout.byteLength}` } });
}

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const ici = new URL(r.url).origin === location.origin, police = /fonts\.(googleapis|gstatic)\.com$/.test(new URL(r.url).hostname);
  if (!ici && !police) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const reponse = await fetch(r, ici ? { cache: 'no-cache' } : undefined);
      if (reponse.status === 200 || reponse.type === 'opaque') cache.put(r, reponse.clone()).catch(() => {});
      return reponse;
    } catch (erreur) {
      const copie = await cache.match(r, { ignoreSearch: ici, ignoreVary: true });
      if (copie) return morceau(r, copie);
      throw erreur;
    }
  })());
});
