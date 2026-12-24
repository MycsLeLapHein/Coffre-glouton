# Le Coffre Glouton

Jeu incrémental de butin pirate en pixel art. Double-clique sur `index.html` pour jouer (navigateur récent).

- Clic : débarquer un pirate (on vide la première case de l'équipage, puis la suivante). Survol : ramasser les pièces. Le coffre est au centre de l'île.
- ZQSD / WASD, flèches, souris au bord ou clic sur la mini-carte : se déplacer.
- Espace : la Langue du coffre (aspire large). 1 à 9 et 0 : changer de pirate. Échap : pause.
- À la fin du chrono, le coffre fait son Grand Rot : rattrape les pièces (celles qui restent valent 40 %).
- Au port : la barre du navire, un arbre de 400 talents sur 8 rayons (un seul animal à bord à la fois), l'aperçu des cartes, des niveaux sans fin (les 4 îles reviennent en boucle, chacune avec son gardien), et des quêtes (journal du capitaine et contrats).

Réglages d'équilibrage : `src/data.js`. Crédits et licences : `CREDITS.md`.

Sur smartphone : toucher pour débarquer un pirate, glisser le doigt pour ramasser, deux doigts (ou les bords, ou la mini-carte) pour se déplacer.

## Installer
Sur la version en ligne, le bouton « Installer le jeu » (ou le menu du navigateur) l'ajoute à l'écran d'accueil ou aux applications. Il fonctionne ensuite hors ligne.
Tout nouveau fichier du jeu doit être ajouté à la liste de `sw.js`.
À chaque mise à jour publiée, changer `VERSION` et `NOUVEAUTES` dans `src/version.js` : le jeu prévient alors les joueurs.
