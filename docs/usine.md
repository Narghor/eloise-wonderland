# L'Usine Filante : conception et état du projet

Document de reprise : à lire en entier avant de travailler sur ce jeu, et à mettre à jour à chaque décision ou étape. Ce dépôt est public : aucune information privée ici.

## Où on en est

- **Étape 1 (éditeur seul) : en ligne**, à l'adresse cachée `#/usine`, sans carte sur l'accueil ni nouveauté annoncée.
- **En attente de Flo :** son avis sur le confort au pouce, et le tracé qu'il garde (sous le doigt ou au-dessus : bouton « Tracé », provisoire, à retirer ensuite).
- **Ne pas commencer l'étape 2 sans son feu vert.**
- Retours déjà traités : toucher une case vide pose un seul tapis, le retoucher le tourne ; entrées en petites flèches orange, sortie en grosse flèche verte.

## Travailler avec Flo

- Répondre en français, court et aéré, sans jargon ni tiret long. Un sujet à la fois, questions autonomes avec un exemple.
- Proposer un plan avant une étape, s'arrêter après chacune : il teste sur son téléphone Android.
- Signaler ce qui paraît faux ou trop gros. Dire ce qui n'a pas pu être vérifié.
- Ses idées et les miennes sont bienvenues, ainsi que les principes de Factorio et de Sandship. Noms, visuels, textes et sons toujours originaux.
- Code : TypeScript et Canvas, aucune nouvelle dépendance, pas d'abstraction pour des besoins futurs. Commentaires sans séparateur décoratif. Fichiers en UTF-8.
- Ne committer que les fichiers de ce jeu. Un push sur `main` redéploie le site.

## Le jeu

Un jeu d'usine qui tourne seul, à bord d'un vaisseau qui grandit. On agence des salles avec des tapis et des machines, la production continue en l'absence du joueur.

Joueur visé : il aime optimiser, débloquer, retrouver sa soute pleine et voir son vaisseau grandir. Environ 10 visites de 2 à 3 minutes par jour, parfois une longue session pour tout réorganiser.

Boucle : miner, transformer, stocker en soute, livrer, acheter une machine ou une salle, réorganiser.

### Le jeu doit résister (demande de Flo, 2026-12-29)

C'est le cœur de la progression. Tout automatiser est **l'objectif de chaque palier**, pas quelque chose d'impossible : à la fin d'un palier, le joueur doit pouvoir se dire « j'ai tout automatisé pour le fer ». Le palier suivant apporte un objet ou un minerai qui casse cet équilibre et relance le défi.

Entre les deux, la production n'est ni parfaite ni équilibrée : il faut faire des concessions. Exemple : transformer une salle pendant une journée pour accumuler le stock qui débloque la quête, l'amélioration ou la machine suivante, puis la remettre comme avant.

Ce que cela impose :

- En début de palier, l'énergie et la place ne suffisent pas à faire tourner toutes les chaînes à la fois. En fin de palier, avec les améliorations gagnées et un bon agencement, elles suffisent pour tout ce que ce palier a débloqué.
- Ce moment doit se voir : le jeu montre que la chaîne du palier tourne seule (forme à trouver à l'étape 2 ou 3).
- Les grandes étapes demandent beaucoup d'un même objet : environ une journée de production d'une salle qui lui est consacrée, bien plus avec l'agencement habituel.
- Ces livraisons se font en plusieurs fois, car la soute ne contient qu'une nuit de production.
- Aucun blocage : la concession coûte du temps, jamais une perte.
- Le simulateur doit vérifier que chaque palier peut être entièrement automatisé avant le suivant, et que changer une salle est vraiment plus rapide que d'attendre.

### Règles validées

- **Énergie :** un réacteur fixe un maximum pour tout le vaisseau. Une machine posée consomme, une machine rangée non. Au-delà du maximum, on ne peut plus en poser. Ni câbles, ni panne. Départ : 10, puis 22, 40, 65, 100 ; foreuse 2, fonderie 3, assembleuse 5 (à régler).
- **Salles libres :** le joueur donne le rôle qu'il veut à chaque salle. Un bonus aux salles spécialisées a été proposé et **refusé** : trop directif.
- **Peu de salles au début :** le jeu doit durer et recevoir beaucoup de contenu ensuite. Passer 6 salles dans la V1 a été écarté : on garde 3 salles (jour 1, jour 2, vers le jour 9), les suivantes viendront avec le contenu futur. Jouer beaucoup dans la journée ne doit pas faire défiler le contenu.
- **Agrandir** (salles, réacteur) se paie en crédits et en objets fabriqués.
- **Machines :** 2 x 2 cases, achetées une fois et acquises, l'exemplaire suivant coûte environ 1,3 fois plus. Poser, déplacer, tourner, ranger : gratuit et sans délai, les objets en cours retournent en soute. Entrées par trois côtés, sortie par un seul.
- **Tapis :** gratuits et illimités, un objet par case, une case par seconde (60 objets par minute).
- **Sas :** contre la coque. Entrée : sort de la soute un objet choisi. Sortie : range en soute.
- **Annuler** rétablit l'agencement, pas les objets produits (sinon on les dupliquerait).
- **Soute :** une capacité par objet, environ 9 h de production au niveau atteint. Pleine, la production s'arrête, rien n'est perdu. Un rangement peut la dépasser.
- **Contrats :** 3 proposés, sans expiration, échangeables, payés selon la valeur des objets. L'un des trois est toujours faisable avec les machines possédées.
- **Hors ligne :** simulation à pas fixe (4 par seconde), déterministe, la même en jeu et au retour, 10 h au plus, par tranches, écarts de temps négatifs ignorés. Si 10 h prennent plus de 1 s sur le téléphone, proposer une autre méthode avant de la coder. Un prototype à 3 salles prenait 90 ms sur PC. Au retour, un résumé court.
- **Glace :** fond après 8 cases de tapis parcourues (pas selon le temps, sinon une soute pleine ferait tout fondre). Tapis rouge au-delà, dès le tracé.
- **Minerai instable :** s'arrête tant qu'une case de tapis voisine porte un autre objet. Rien n'est détruit, un lien rouge montre le coupable.
- Aucune pénalité d'absence, notification ou série quotidienne. Pas de prestige : le vaisseau est permanent.

### Contenu de la V1 (chiffres de départ)

Durée visée : 2 à 3 semaines. Du contenu sera ajouté juste après.

Machines, par minute : foreuse 15 minerais ; fonderie 15 lingots ; presse 7,5 plaques (2 lingots de ferrite) ; tréfileuse 15 fils (cuprine) ou tiges (ferrite), 2 par lingot ; assembleuse 7,5 ; stabilisateur 7,5 cristaux (2 voltites). Plus le répartiteur et le croisement de tapis.

16 objets : ferrite, cuprine (zone 1), glace, voltite l'instable (zone 2) ; 2 lingots, plaque, fil, tige, cristal ; circuit (1 plaque + 2 fils), moteur (2 tiges + 3 fils), cartouche froide (1 glace + 1 plaque), batterie (1 cristal + 1 cartouche froide), processeur (2 circuits + 1 cartouche froide), propulseur (1 moteur + 1 batterie + 1 processeur).

| Niveau | Déblocage | Nouveau goulot | Moment visé |
|---|---|---|---|
| 1 | foreuse et fonderie offertes | le minerai | moins de 5 min |
| 2 | presse | les lingots | jour 1 |
| 3 | cuprine, tréfileuse, répartiteur, croisement | la place | jour 1 |
| 4 | assembleuse, circuit | plaques et fils à équilibrer | jour 1 |
| 5 | 2e salle, puis moteur | les fils | jour 2 |
| 8 | glace, cartouche froide | des trajets courts | jour 6 |
| 9 | voltite, stabilisateur | un couloir isolé | jours 7 et 8 |
| 10 | 3e salle, batterie | l'énergie entre les salles | jour 9 |
| 12 | processeur | les circuits | semaine 2 |
| 14 | propulseur, grand contrat final | tout à la fois | fin |

Salles d'environ 65 cases, visibles en entier sans zoom : carrée 8 x 8, longue 6 x 11, en L 8 x 10 avec un coin en moins. Une vue du vaisseau montre les salles et leur état.

Hors V1, ne pas coder ni préparer : combats, gaz et tuyaux, câbles et pannes d'énergie, plans enregistrables, troisième zone, prestige.

### Question ouverte

Changer une salle pendant un jour oblige à la redessiner deux fois au doigt. À juger quand la 2e salle sera jouable : garder deux agencements par salle éviterait cette corvée, mais les plans enregistrables sont hors V1. À décider avec Flo.

### Sauvegarde et intégration

- `readGame` et `writeGame`, bloc `factory`, numéro de version, lecture défensive. Une mise à jour n'efface jamais une partie. `writeGame` réécrit toute la sauvegarde du site : jamais à chaque pas, mais après une modification (regroupée), au passage en arrière-plan et en quittant l'écran.
- Pièces du site : 2 à 5 par contrat, 40 par jour au plus. Hors rotation du défi du jour.
- À la publication seulement : carte dans `home.ts`, nouveauté dans `changelog.ts`, ligne dans le README.

## Étapes (s'arrêter après chacune)

1. Éditeur seul. Faite, essai en cours.
2. Une salle jouable : zone 1, réacteur, soute, contrats, achats, sauvegarde, hors ligne. Flo y joue 3 ou 4 jours. Feu vert obligatoire ensuite.
3. Simulateur `tools/factory-sim.mjs`, 2e salle, vue du vaisseau, réglage du rythme. Trois profils : 10 visites par jour (référence), 1 visite par jour, agencements médiocres. Agencements écrits à la main, débits mesurés par le vrai moteur, date de chaque déblocage, longues périodes sans nouveauté signalées.
4. Zone 2, 3e salle, reste du contenu.
5. Sons, animations, équilibrage final.

À chaque étape : tester la logique (conservation des objets, même résultat en jeu et hors ligne), lancer le build, vérifier que les autres jeux marchent.

## Le code

| Fichier (`src/games/factory/`) | Rôle |
|---|---|
| `data/` | objets, machines et recettes, salles |
| `logic/layout.ts` | pièces posées, places permises, entrées et sorties |
| `logic/beltPath.ts` | tapis tracé au doigt, tapis seul |
| `logic/simulation.ts` | le moteur, sans horloge ni hasard ni affichage |
| `logic/history.ts` | annuler et rétablir |
| `view/roomEditor.ts` | tous les gestes |
| `view/roomView.ts`, `view/pieceArt.ts` | dessin de la salle et des pièces |
| `view/rateMeter.ts` | débit par minute |
| `factoryScreen.ts` | écran, boutons, retour arrière d'Android |

- `node tools/factory-check.mjs` : tests de la logique.
- `node tools/drive.mjs scenario.mjs dossier` : joue au doigt simulé et prend des captures (`npm run dev` doit tourner ; le chemin du navigateur est en tête du fichier, à adapter au PC).
- Quand un nouveau moyen fait entrer ou sortir un objet, le compter dans `made` et `used` : la conservation des objets en dépend.
- Fluidité, processeur ralenti 6 fois et sans carte graphique : 48 images par seconde avec quelques pièces, 33 avec 64 tapis. Si le téléphone saccade, dessiner le corps des tapis une seule fois par agencement.
- Le geste de retour d'Android part des bords : garder la marge autour de la salle.
