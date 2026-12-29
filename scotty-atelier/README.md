# Scotty, chat de cape et d'épée : l'atelier

Jeu d'énigmes pour téléphone, en HTML, CSS et JavaScript simples, sans outil de construction : des balises `<script>` classiques et un espace de noms global `Game`. Il a son propre style (nuit bleu sombre et doré), différent du reste du site.

Ce dossier n'est jamais publié : Vite ne met en ligne que `public/` et la page du site. Le dépôt GitHub étant public, son contenu reste lisible sur GitHub.

## Où sont les fichiers

```
public/scotty/                  le jeu publié, à l'adresse /scotty/ du site
  index.html                    écrans du jeu et liste des scripts chargés
  icon.svg                      Scotty sur la tuile de l'accueil du site (tiré de Game.CAT_MARKUP, à refaire si le chat change)
  css/style.css                 apparence commune
  js/core.js                    outils de base, registre des aventures, sauvegarde (clé localStorage 'scotty-v1')
  js/kit.js                     briques des salles : Scotty, ciel, glisser-déposer, cadenas, capteurs, sons, écran allumé
  js/logic/                     énigmes de logique générées (cadenas à indices, dalles)
  js/engine.js                  déroulement : accueil, chapitres, histoire, indices, victoire
  adventures/chateau/           aventure 1 : adventure.js (histoire des 10 chapitres, objets du sac) et les chapitres publiés (1 à 6)

scotty-atelier/                 jamais publié
  a-publier/                    chapitres écrits et testés, en attente de publication (vide : les chapitres 3 à 5 sont publiés depuis le 2026-12-27)
  brouillons/                   chapitres 7 à 10, joués jusqu'à la victoire par leur play_cN, pas encore essayés par la joueuse (le 6 est publié depuis le 2026-12-29)
  tous-les-niveaux.html         page de test : le jeu avec tous les chapitres, toutes les salles ouvertes
  tests/                        scripts de test dans Edge headless
```

La tuile du jeu sur l'accueil du site est dans `src/home.ts` (`scottyTile`) et `src/style.css` (`is-scotty`).

## Les pièces pour le compagnon

Chaque salle rapporte des pièces à sa première réussite seulement : 5 (🐾), 10 (🐾🐾), 15 (🐾🐾🐾), 25 pour un boss (`COINS_BY_DIFFICULTY` et `BOSS_COINS` dans `js/engine.js`). Une salle passée ne rapporte rien tant qu'elle n'est pas réussie ; les indices ne changent rien.

Le jeu n'écrit jamais dans la sauvegarde du site : il additionne ses pièces dans la sienne (`coinsEarned` sous `scotty-v1`). L'accueil du site verse au compagnon ce qu'il n'a pas encore versé, avec un bandeau, et retient le total versé (`src/games/scotty/scottyCoins.ts`). Une sauvegarde de Scotty remise à zéro ne rapporte plus rien tant qu'elle n'a pas dépassé ce total.

La progression de Scotty n'est pas dans l'export de sauvegarde du site.

## Tester

1. Double-cliquer sur `Lancer.cmd` à la racine du dépôt.
2. Ouvrir `/scotty-atelier/tous-les-niveaux.html` : tous les chapitres, publiés ou non, toutes les salles ouvertes. `#idSalle` à la fin de l'adresse ouvre une salle précise (par exemple `#c3-noir`).
3. Le jeu tel qu'il est publié : `/scotty/index.html`, et `/scotty/index.html?dev` pour ouvrir toutes ses salles.

## Publier un chapitre

1. Déplacer `a-publier/chapitreN.js` (et son `chapitreN.css` s'il en a un) dans `public/scotty/adventures/chateau/` (le CSS dans `public/scotty/css/`).
2. Dans `public/scotty/index.html`, ajouter la ligne `<script src="adventures/chateau/chapitreN.js"></script>` après le chapitre précédent, et la ligne du CSS dans `<head>`.
3. Dans `tous-les-niveaux.html`, retirer ce chapitre des deux listes du haut.

## Écrire un nouveau chapitre

1. L'introduction et la conclusion du chapitre sont déjà dans `public/scotty/adventures/chateau/adventure.js` jusqu'au chapitre 7 ; les chapitres 8 à 10 n'ont qu'un titre.
2. Créer `brouillons/chapitreN.js` sur le modèle des autres, terminé par `Game.addRooms('chateau', 'cN', [...])`. Ses styles propres vont dans `brouillons/chapitreN.css`.
3. L'ajouter aux deux listes du haut de `tous-les-niveaux.html`.
4. Une fois toutes ses salles jouées jusqu'à la victoire, le passer dans `a-publier/`.

Types de salle (`type`) : `astuce`, `logique`, `minijeu`, `capteur` (affiché « Téléphone »), `boss`.

## Règles à garder

- Dosage (retours d'Eloise et Florian, 2026-12-27) : une énigme se résout de tête ou en tâtonnant, jamais avec un calepin ni cinq minutes de calcul. Les chapitres 1 et 2 restent plutôt faciles mais amusants ; à partir du chapitre 3, des salles vraiment difficiles de réflexion ou d'essais, et des mini-jeux qui changent tout (comme IQ Dungeon). Les salles trop dures mises de côté sont dans `salles-difficiles.js`.
- Trois sortes de salles, validées avec Florian le 2026-12-27 :
  - devinette (`astuce`) : une idée à trouver en observant la scène, jamais en essayant tout ; une erreur coûte quelque chose de visible ; une fois l'idée trouvée, le geste est évident ;
  - réflexion (`logique`) : de tête en une à trois minutes aux chapitres 1 et 2 ; à partir du chapitre 3, quelques salles vraiment difficiles de réflexion ou d'essais (avec annulation), jamais de calcul de toutes les possibilités ;
  - mini-jeu (`minijeu`, `capteur`) : adresse, réflexes, mémoire, rythme, pour respirer entre deux salles de réflexion.
  Dans chaque chapitre, on alterne facile, plus dur et mini-jeu ; le boss est la salle la plus dure, mais juste.
- Le hasard ne doit pas gagner : toucher n'importe quoi en boucle ne résout pas une salle (sauf les toutes premières, qui apprennent à toucher et à glisser). Une erreur coûte quelque chose de visible (le nuage revient, la jauge se remplit, le chef reprend sa clé). Vérifier avec `tests/hasard.mjs`.
- Consignes (retour des testeurs, 2026-12-29 : « les jeux sont cool, mais les instructions sont souvent dures à comprendre, on devine ce qu'on attend de nous ») : le `goal` d'une salle tient en deux phrases courtes, l'objectif concret puis le geste et la règle (« Touche un blason pour changer son symbole. Trouve l'ordre qui respecte les six phrases du parchemin. »). Pas d'histoire dans le `goal` : elle va dans les écrans de chapitre, les `victory` et les répliques. La difficulté vient de l'énigme, jamais de la compréhension de la consigne. Une devinette garde son idée cachée, mais dit clairement ce qu'il faut obtenir et ce qu'on peut toucher. Les notes du panneau (règles affichées sous la scène) suivent la même règle.
- Difficulté (même retour : « les niveaux 1 à 50 ont été terminés trop facilement ») : les chapitres 6 à 10 montent nettement (énigmes plus grandes, mini-jeux plus rapides avec moins de vies, devinettes avec une étape de plus, boss avec une manche de plus), toujours sans calepin.
- Indices : le premier s'ouvre après 1 minute dans la salle, le second après 3, « Passer la salle » après 5 (engine.js, `HINT_DELAYS_SECONDS`, `SKIP_DELAY_SECONDS`) ; immédiats en mode test (?dev).
- Quand le joueur touche quelque chose, un visuel (mouvement, flèche, tremblement, son, vibration) plutôt qu'un message.

- L'`id` d'une salle ne change jamais une fois publiée : la sauvegarde s'appuie dessus.
- Alterner salles faciles et difficiles dans un chapitre ; la dernière est un boss.
- Chaque salle « Téléphone » garde une solution tactile, pour jouer sur ordinateur.
- L'inclinaison et la secousse ne marchent qu'en https (GitHub Pages convient) ; sur iPhone, le bouton « Activer les capteurs » est obligatoire.
- Les sons suivent le volume et la sourdine du site (clés `sound-effects-volume` et `casino-sound-muted`) ; le bouton 🔊 de l'accueil du jeu change ce même réglage.

## Scripts de test (`tests/`)

Edge : `C:/Program Files (x86)/Microsoft/EdgeCore/159.0.4402.78/msedge.exe`. Toujours donner des chemins absolus pour le dossier de sortie, sinon Edge ouvre des fenêtres d'erreur.

| script | rôle |
|---|---|
| `play.mjs` | joue chaque salle des chapitres 1 à 3 jusqu'à la victoire |
| `play_c4.mjs` à `play_c10.mjs` | pareil pour les chapitres 4 à 10 |
| `real_c5.mjs` | vraie souris dans la salle des pattes (chapitre 5) |
| `shoot.mjs` | ouvre des salles, relève les erreurs JavaScript, fait une capture par salle (format téléphone) |
| `shoot_pc.mjs` | pareil en format ordinateur |
| `hitcheck2.js`, `taqcheck.js` | à passer à `shoot.mjs` : objets touchables cachés ou hors écran, position des tuiles du taquin |
| `parcours.mjs` | sur le site construit : accueil, tuile, jeu, fin du chapitre 2, retour, son, écran allumé |
| `espion-sons.js` | utilisé par `parcours.mjs` pour compter les sons joués |
| `hasard.mjs` | le joueur qui fait n'importe quoi pendant 45 secondes par salle : une salle qu'il gagne se résout sans réfléchir |
| `barres.mjs` | barre d'état et barre de navigation simulées (application installée sur Android) : la salle doit rester entre les deux |
| `pieces.mjs` | sur le site construit : pièces à la première réussite, salle rejouée ou passée, versement par l'accueil une seule fois |
| `enigmes/` | solveurs écrits à la conception des énigmes logiques (unicité des solutions) ; ils contiennent les grilles de l'époque, à comparer au chapitre avant de s'y fier |

Exemples, `Lancer.cmd` ouvert (le port est celui qu'affiche Vite) :

```
node play.mjs <edge.exe> http://localhost:5173/scotty-atelier/tous-les-niveaux.html <dossier de sortie absolu> c3-noir,c3-taquin
node shoot.mjs <edge.exe> http://localhost:5173/scotty-atelier/tous-les-niveaux.html <dossier de sortie absolu> c6-xxx,c6-yyy "$(cat hitcheck2.js)"
```

Pendant que des fichiers changent (ou pour lancer plusieurs tests à la fois), le serveur de Lancer.cmd recharge la page à chaque modification et interrompt les tests. Mieux vaut alors un serveur simple : un dossier avec deux liens (`scotty` vers `public/scotty`, `scotty-atelier` vers `scotty-atelier`), servi par `python -m http.server 5299`. Chaque script accepte `EDGE_PORT=...` pour tourner en même temps qu'un autre.

Le dernier argument de `play*.mjs` (liste de salles) est facultatif : sans lui, toutes les salles du script sont jouées.
`parcours.mjs` et `pieces.mjs` attendent l'adresse du site construit (`npm run build`, puis servir `dist/` sous `/eloise-wonderland/`).
