# La Ferme — document de conception

> État : **lot 1 CODÉ le 15/11/2026** (`src/games/farm/`, route `#/ferme`), **non publié, jamais joué sur téléphone**.
> Ce qui a été tranché en le codant : section 12. L'économie est mesurée par `tools/farm-sim.mjs` (section 8bis),
> qui lit désormais les vraies données du jeu.
> Ce document est la source de vérité du chantier : une décision prise en conversation s'écrit ici.
> Les chiffres sont des **points de départ**, à remesurer avec l'outil de simulation (section 9) avant d'être crus.
> **Règle (Flo, 05/12) : on dimensionne pour Accro++**, le profil calé sur la vraie partie d'Eloise (section 28),
> pas pour la régulière : chaque mise à jour se chiffre d'abord sur Accro++ (rythme, Éloisettes, saturation).

---

## 1. La vision

Un jeu de ferme complet, à la Farmville : une ferme qu'on agrandit, des cultures, des animaux, des machines,
des commandes à servir, et de la **décoration qu'on place où on veut**. Chacun organise sa ferme à sa façon.

On y joue par petites visites tout au long de la journée, comme sur mobile, **sans jamais être puni d'être parti**.
Le jeu doit être assez riche pour qu'on y joue « à fond », Flo compris : du contenu qui arrive par vagues, des buts
à toutes les échelles, et une interface soignée.

Décisions prises (15/11) :
- un jeu **séparé** : la Maison et son potager ne changent pas (tant qu'Eloise ne demande rien) ;
- une monnaie **propre** au jeu : les **Éloisettes 🌰** ;
- des **boosters** qu'on achète avec les pièces du site et qu'on gagne en jouant ;
- une **vue de dessus « penchée »** : grille de cases carrées, objets dessinés debout sur leur case (choix B) ;
- des **quêtes et des objectifs** qui débloquent le contenu.

On ne reprend ni les noms, ni les dessins, ni les textes des jeux du commerce : seulement les mécaniques du genre.

---

## 2. Les règles anti-frustration (non négociables)

1. **Rien ne se perd.** Une récolte mûre, un œuf, un pain attendent indéfiniment. Aucun animal ne meurt, aucune
   plante ne fane. (C'est l'inverse du jeu Potager, qui est un puzzle et le reste.)
2. **Pas d'énergie.** On peut toujours jouer ; ce qui limite, c'est le temps de production, pas une jauge.
3. **Pas de grange qui déborde.** Le stock est illimité.
4. **Les commandes n'expirent pas.** Les tâches du jour se renouvellent mais rater un jour ne coûte rien
   (pas de série à perdre).
5. **Toujours quelque chose à faire en 2 minutes**, et toujours quelque chose de long à lancer avant de partir.
6. **L'absence rapporte** : au retour, tout est prêt à ramasser, les noisetiers ont donné, de nouvelles commandes
   sont arrivées.
7. **Chaque minuteur se lit** : jamais une barre seule. Un champ qui pousse montre une barre **et le temps restant**
   (« Encore 1 min 58 », choix de Flo du 15/11 au premier test). **Jamais une heure de la journée** : machines,
   enclos, noisetier, Gaston et nouvelles commandes disent le temps restant (« dans 4 min 05 »), qui défile tout
   seul (`timeLeft` / `refreshTimesLeft`, farmPanels) ; le joueur ne calcule pas une heure (Flo, 15/11, redemandé).
8. **Accélérer se gagne en jouant** (boosters), et ne devient jamais nécessaire pour avancer.

---

## 3. Les boucles de jeu

| échelle | ce qu'on fait |
|---|---|
| **la minute** | glisser le doigt sur les champs pour récolter et ressemer, ramasser les œufs, relancer le Moulin |
| **la visite (5-15 min)** | servir 2-3 commandes, lancer une fabrication longue, dégager un bout de friche, placer une déco |
| **la journée** | les 3 petites tâches, une ou deux quêtes de l'histoire, un niveau de temps en temps |
| **la semaine** | un grand projet du village qui ouvre une nouvelle zone, une nouvelle machine, une médaille |

---

## 4. Les systèmes

### 4.1 Le terrain

- La carte est une grille de cases. **Lot 1 : 24 × 24 cases**, découpées en **16 parcelles de 6 × 6**.
- Au départ, les **4 parcelles du centre** sont à nous (12 × 12 cases).
- Une parcelle **voisine** d'une parcelle possédée s'achète en Éloisettes, avec un niveau minimum.
- Certaines parcelles ne s'ouvrent que par un **grand projet** (exemple : le pont mène à la rive, à l'est).
- Les parcelles achetées sont en **friche** : buissons, souches, rochers. On les dégage un par un contre des
  Éloisettes ; chacun donne de l'XP, et parfois des Éloisettes ou un booster en surprise.
- Plus tard, la carte grandira (la même logique de parcelles, sans rien changer au code).

### 4.2 Les objets qu'on pose

Tout ce qui est sur la carte est un **objet posé** : un type, une position, une taille (1 × 1, 2 × 2, 3 × 3…).
Champs, enclos, machines, arbres et décos partagent **le même code** pour être achetés, posés, déplacés, rangés.

- **Mode « Aménager »** : on déplace tout librement (fantôme vert si la place est libre, rouge sinon).
  Un objet en cours de production se déplace sans rien perdre.
- **Ranger** une déco la met dans l'inventaire de déco, pour la reposer plus tard.
- **Tourner** : tout objet se tourne d'un quart de tour (décidé le 15/11). Sa taille s'échange (un objet 2 × 3
  devient 3 × 2). Chaque objet a **2 dessins**, de face et de profil ; le profil retourné en miroir donne le
  troisième côté, et le dos reprend la face sauf exception. C'est ce qui garde le coût des dessins raisonnable.

### 4.3 La production : un seul moteur

Une culture, un animal, une machine, un arbre sont tous une **source de production** :
des **entrées**, des **sorties**, une **durée**. Un seul moteur de minuteurs pour tout le jeu.

- **Champ** (1 × 1) : on sème une culture (graine payée en Éloisettes), elle pousse, on récolte.
  **Glisser le doigt** sur plusieurs champs sème ou récolte tout le trajet d'un coup.
- **Enclos** (3 × 3) : il accueille quelques animaux. Chaque animal mange 1 aliment, produit après un temps,
  puis attend qu'on ramasse. On le nourrit à nouveau d'un tap (ou du doigt glissé).
- **Machine** (2 × 2) : une **file d'attente** de recettes (2 places au départ, on en achète jusqu'à 6) ;
  ce qui sort attend sur un plateau.
- **Arbre** (2 × 2) : redonne tout seul, sans être replanté (le noisetier donne des Éloisettes).

### 4.4 La grange

Le stock de tout ce qu'on produit, **illimité**. On peut y **vendre** un produit au marchand, à **la moitié de sa
valeur** : c'est le débouché de secours, les commandes paient 3 fois mieux. (Mesuré : au prix plein, « semer du blé
et le revendre » devenait la meilleure stratégie et les machines ne servaient plus à rien.)

### 4.5 Les commandes

- Un **tableau de commandes** : 3 places au départ, 6 au niveau 8.
- Une commande = 1 à 3 produits débloqués, en quantités qui suivent le niveau.
- Elle paie **≈ 1,6 × la valeur des produits** en Éloisettes, plus l'XP des produits.
- Une commande servie est remplacée **1 minute** après ; une commande refusée, **15 minutes** après
  (ou tout de suite avec un booster « Coup de main »).
- Les commandes n'expirent jamais.

### 4.6 Niveaux et XP

L'XP vient surtout de ce qui **transforme et livre** : les commandes (~45 %), les tâches du jour, les machines et
les animaux. Les cultures en donnent peu, et le blé et le maïs n'en donnent pas : sinon, rester planté devant 20
champs de blé à 2 minutes battait tout le reste (mesuré : 62 % de l'XP d'une joueuse très active venait des champs).

Chaque niveau débloque **au moins une chose** et donne des boosters. Lot 1 : niveaux 1 à 15.

La table d'XP est écrite à la main, pas par une formule : les 5 premiers niveaux tombent le premier jour (l'accroche),
puis chaque niveau prend de plus en plus de temps, sans qu'aucun ne s'éternise.

| du niveau | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| XP pour passer au suivant | 15 | 30 | 50 | 80 | 200 | 320 | 480 | 680 | 950 | 1 600 | 2 900 | 3 700 | 4 500 | 5 300 |

### 4.7 Objectifs et quêtes (ce qui débloque le contenu)

| couche | rôle |
|---|---|
| **Niveaux** | la colonne vertébrale : ils ouvrent cultures, machines, décos, parcelles |
| **L'histoire du village** | une suite de quêtes de 1 à 3 objectifs, racontées par des villageois. Sert de tuto au début. Certaines débloquent du contenu (un animal, une recette) |
| **Les grands projets** | de gros objectifs à plusieurs livraisons pour restaurer un lieu du village ; ils ouvrent des **zones** |
| **Les petites tâches du jour** | 3 tâches courtes, renouvelées chaque jour ; rapportent Éloisettes + booster, un coffre si les 3 sont faites |
| **Les médailles** | pour les complétionnistes : bronze / argent / or (exemple : 10 / 100 / 1 000 vaches traites) |

### 4.8 Les boosters

| booster | effet | prix (pièces du site) |
|---|---|---|
| **Engrais** | un champ est mûr tout de suite | 5 |
| **Arrosoir** | tous les champs : temps restant divisé par 2 | 25 |
| **Sablier** | une machine ou un animal : −1 h sur ce qui est en cours | 15 |
| **Coup de main** | une commande refusée est remplacée tout de suite | 10 |

Sources : la **boutique** (pièces du site), les **niveaux**, les **quêtes**, les **tâches du jour**, la friche (rare),
et **les jeux du site** : en finissant un niveau de n'importe quel jeu, une chance de gagner un booster
(même mécanisme que le ticket de casino).

**La boutique a un stock par jour**, et c'est ce qui empêche d'acheter sa progression avec les pièces :
**5 Engrais, 1 Arrosoir, 3 Sabliers, 2 Coups de main** par jour, et **2 boosters au plus** gagnés par jour dans les
autres jeux. Les boosters gagnés dans la ferme (niveaux, quêtes, tâches) ne sont pas plafonnés : ils sont rares par
nature. Mesure en section 8bis : avec ce plafond, tout acheter chaque jour fait gagner **0 à 10 %** de temps ;
sans plafond, une joueuse qui achète tout irait **2 fois plus vite** (et dépenserait ~17 000 Engrais).

### 4.9 La déco

Purement décorative au début (décidé le 15/11) ; un score de « Charme » pourra venir plus tard.
Chaque déco a un prix, une taille, un niveau de déblocage. Beaucoup de décos = beaucoup de dessins : c'est là que
le contenu grossira le plus.

---

## 5. Le modèle de données (la base qui accepte beaucoup de contenu)

Trois principes :

1. **Tout le contenu est une ligne de données.** Ajouter une culture, une machine, une déco, une quête, c'est ajouter
   une ligne, pas du code.
2. **Une seule règle de déblocage.** Chaque ligne dit ce qui l'ouvre ; une seule fonction (`isUnlocked`) décide.
3. **Les quêtes écoutent des événements.** La logique annonce ce qui se passe ; une quête est une liste d'objectifs
   écrits avec ces événements.

Et deux règles de sauvegarde :
- **les identifiants sont stables et jamais réutilisés** (on ajoute en fin de liste, on ne renomme pas un id) ;
- **la sauvegarde a un numéro de version** et une migration pour chaque changement de forme.

Esquisse des types (indicative, les noms sont à valider) :

```ts
type Unlock = { level: number } | { quest: QuestId } | { project: ProjectId };

interface Item {            // tout ce qui va dans la grange
  id: ItemId;
  name: string;
  value: number;            // prix de vente au marchand, base des commandes
  xp: number;
}

interface Recipe {          // ce qu'une source de production sait faire
  id: RecipeId;
  inputs: Partial<Record<ItemId, number>>;
  outputs: Partial<Record<ItemId, number>>;
  minutes: number;
  unlock: Unlock;
}

interface Placeable {       // tout ce qui se pose sur la carte
  id: PlaceableId;
  name: string;
  kind: 'field' | 'pen' | 'machine' | 'tree' | 'deco';
  size: [number, number];
  price: number;
  unlock: Unlock;
  recipes?: RecipeId[];     // champ, enclos, machine, arbre
  maxCount?: number;        // par exemple 3 noisetiers
}

type FarmEvent =
  | { type: 'harvest' | 'collect' | 'produce' | 'deliver' | 'sell'; item: ItemId; count: number }
  | { type: 'place' | 'buy'; placeable: PlaceableId }
  | { type: 'clear'; obstacle: ObstacleId }
  | { type: 'order' }
  | { type: 'level'; level: number };

interface Objective { event: FarmEvent['type']; target?: string; count: number; text: string }
```

Le temps : toutes les fonctions de logique prennent l'heure `now` en paramètre. Rien ne tourne en arrière-plan :
une production est un `readyAt`, l'état se lit à l'ouverture. `MINUTE_MS` passe à 1 seconde en mode test
(comme la Maison), pour vérifier les minuteurs en quelques secondes.

Les **compteurs** (combien de blés récoltés, de vaches traites…) sont tenus une fois, à partir des événements :
les médailles et les statistiques les lisent, sans rien sauvegarder de plus.

---

## 6. L'interface

L'écran est la ferme en plein écran, avec un bandeau en haut et une barre en bas.

- **En haut** : le niveau et sa barre d'XP, les Éloisettes, les boosters.
- **En bas** : Grange · Commandes · Quêtes · Boutique · Aménager.
- **La carte** : on la fait glisser au doigt ; deux niveaux de zoom (pincer, ou un bouton sur PC).
- **Toucher un objet** ouvre une petite bulle à côté : les graines à semer, la file de la machine, le temps restant.
- **Glisser le doigt** depuis une graine (ou la faucille) sur les champs : semer / récolter en un geste.
- **Ce qui est prêt se voit** : une petite icône qui sautille au-dessus (sans animer d'ombres ni de filtres :
  sur téléphone, seulement des déplacements et de la transparence).
- **Le retour** : les produits ramassés volent jusqu'au bouton Grange, l'XP monte en petits chiffres,
  un passage de niveau montre tout ce qui vient de s'ouvrir.
- **Les tutos** : les premières quêtes de l'histoire montrent chaque geste ; plus un `?` comme tous les jeux du site.

Le rendu est un **canvas** (des centaines de cases et d'objets restent fluides sur téléphone) : les dessins sont
préparés une fois en images, puis posés ; on redessine seulement ce qui bouge.

**Direction artistique** : le style de la Maison (contour sombre, 3 tons, cosy, que préfère Eloise).

**Maquette jouable (15/11)** : https://claude.ai/artifact/HxYizKZdfMd3xedpfZQKqV (privée, à partager depuis son
menu Partager). Une ferme au niveau 6 dessinée en pixel art (tuiles de 16 px, contour sombre ajouté automatiquement
autour de chaque dessin), et trois habillages d'interface : **A · Bonbon** (les couleurs du site), **B · Bois et
papier**, **C · Autocollant** (le contour des dessins reporté sur l'interface). **Choisi par Flo le 15/11 : B · Bois et
papier** (barre du bas en planches, fiches et panneaux en papier kraft, vert pour les actions, police ronde Fredoka).
Le code de dessin de la maquette (sprites dessinés par programme, puis contour) est la base prévue pour `farmArt.ts`.

---

## 7. Le contenu du lot 1

Toutes les valeurs sont des points de départ.

### 7.1 Les cultures

Plus une culture est longue, moins elle rapporte **par minute**, mais plus elle rapporte **par visite** :
les courtes récompensent qui joue souvent, les longues se lancent avant de partir.

| culture | niveau | durée | graine | récolte | valeur | XP par récolte |
|---|---|---|---|---|---|---|
| Blé | 1 | 2 min | 1 🌰 | 2 | 1 | 0 |
| Maïs | 2 | 5 min | 2 🌰 | 2 | 3 | 0 |
| Carotte | 3 | 10 min | 3 🌰 | 2 | 4 | 1 |
| Tomate | 5 | 30 min | 5 🌰 | 2 | 8 | 1 |
| Fraise | 7 | 1 h | 8 🌰 | 2 | 12 | 2 |
| Tournesol | 9 | 2 h | 10 🌰 | 2 | 18 | 2 |
| Citrouille | 11 | 4 h | 15 🌰 | 2 | 28 | 3 |
| Coton | 13 | 8 h | 20 🌰 | 2 | 40 | 4 |

Les graines se paient en Éloisettes (décidé le 15/11).
Champs : 6 au départ, puis 6 + 1,3 par niveau gagné (24 au niveau 15) ; un champ coûte 15 🌰, puis 10 de plus
à chaque champ acheté.

### 7.2 Les animaux

| animal | niveau | enclos (3 × 3) | places | prix animal | mange | durée | donne |
|---|---|---|---|---|---|---|---|
| Poule | 2 | Poulailler, 60 🌰 | 6 | 20 🌰 | aliment pour poules | 20 min | Œuf (6) |
| Vache | 6 | Étable, 250 🌰 | 5 | 60 🌰 | aliment pour vaches | 1 h | Lait (14) |

### 7.3 Les machines

| machine (2 × 2) | niveau | prix | recettes |
|---|---|---|---|
| **Moulin** | 2 | 40 🌰 | aliment pour poules (2 blés + 1 maïs → 3, 5 min) · farine (3 blés → 1, 10 min, niv. 4) · aliment pour vaches (2 maïs + 1 carotte → 3, 10 min, niv. 6) |
| **Fournil** | 4 | 120 🌰 | pain (2 farines → 1, 30 min) · tarte aux carottes (1 farine + 2 carottes + 1 œuf, 45 min, niv. 5) · gâteau aux fraises (1 farine + 2 œufs + 3 fraises + 1 crème, 2 h, niv. 9) · tarte à la citrouille (1 farine + 1 citrouille + 1 œuf + 1 beurre, 3 h, niv. 11) |
| **Laiterie** | 7 | 200 🌰 | crème (1 lait, 20 min) · beurre (2 laits, 30 min) · fromage (3 laits, 2 h, niv. 12) |
| **Filature** | 14 | 400 🌰 | fil (2 cotons → 1, 1 h) · tissu (3 fils → 1, 3 h, niv. 15) |

La valeur d'un produit fabriqué = la valeur de ses entrées + 20 à 40 % ; les longues fabrications gagnent plus.

### 7.4 Les arbres

| arbre (2 × 2) | niveau | prix | donne |
|---|---|---|---|
| **Noisetier** (3 au plus) | 5 | 150 🌰 | ~35 % d'une commande moyenne de son niveau (±25 %), toutes les 4 h : ~35 au niv. 5, ~63 au niv. 10, ~175 au niv. 30 (16/11 ; avant : 5 à 10) |

### 7.5 La friche

| obstacle | taille | coût | XP | surprise |
|---|---|---|---|---|
| Buisson | 1 × 1 | 5 🌰 | 2 | parfois quelques Éloisettes |
| Souche | 1 × 1 | 15 🌰 | 4 | parfois un booster |
| Rocher | 1 × 1 | 25 🌰 | 5 | parfois un booster |
| Gros rocher | 2 × 2 | 60 🌰 | 12 | un booster |

Parcelles : 100, 200, 350, 550, 800… 🌰, chacune avec un niveau minimum.

### 7.6 Les décos (environ 15)

Barrière en bois, haie, parterres de fleurs (3 couleurs), chemin pavé, chemin de terre, banc, puits (2 × 2),
épouvantail, lanterne, brouette, pommier décoratif (2 × 2), tas de bûches, nichoir, petite mare (2 × 2).

### 7.7 Les villageois de l'histoire

De nouveaux personnages, propres à la ferme :
- **Marthe**, la fermière voisine, qui guide les débuts ;
- **Léon**, le meunier ;
- **Rosalie**, la fleuriste, pour les décos ;
- **Basile**, le charpentier, pour les grands projets.

### 7.8 Les premières quêtes (le tuto)

| # | qui | objectifs | récompense |
|---|---|---|---|
| 1 | Marthe | Récolter 6 blés | 20 🌰, 1 Engrais |
| 2 | Marthe | Semer 6 blés | 20 🌰 |
| 3 | Marthe | Servir 1 commande | 30 🌰 |
| 4 | Léon | Construire le Moulin · fabriquer 3 aliments pour poules | 40 🌰 |
| 5 | Marthe | Construire le Poulailler · acheter 2 poules · ramasser 2 œufs | 50 🌰, 1 Sablier |
| 6 | Basile | Dégager 3 obstacles | 40 🌰 |
| 7 | Rosalie | Placer 3 décos | 1 déco offerte (parterre de fleurs) |
| 8 | Léon | Fabriquer 2 farines | 50 🌰 |

Puis une vingtaine de quêtes jusqu'au niveau 15, une ou deux ouvertes à la fois, chacune annoncée par son villageois.

### 7.9 Le premier grand projet

**Le vieux pont** (Basile), ouvert au niveau 10 :
4 étapes de livraison (exemple : 15 pains, 10 beurres, 20 fraises, 5 tissus, plus des Éloisettes pour le bois).
Il ouvre **la rive**, à l'est : de nouvelles parcelles. Ce qui vivra sur la rive (étang, canards…) vient au lot 2.

### 7.10 Les tâches du jour

Tirées parmi des modèles débloqués : « récolter 20 cultures », « fabriquer 5 produits », « servir 3 commandes »,
« dégager 2 obstacles », « ramasser 6 produits d'animaux »… Chacune rapporte des Éloisettes et un booster ;
les 3 faites ouvrent un coffre.

---

## 8. Les lots

| lot | contenu |
|---|---|
| **1** | le moteur entier (terrain, objets posés, production, grange, commandes, niveaux, quêtes, projets, tâches du jour, médailles, boosters), le contenu de la section 7 |
| **2** | la rive : étang, canards, moutons et laine, arbres fruitiers, confiturerie, nouvelles décos, niveaux 16-25 |
| **3** | ruche et miel, verger, saisons et événements du calendrier, races rares à collectionner |
| **4+** | nouvelles zones et projets, beaucoup de décos, niveaux jusqu'à 50 |

Le lot 1 est gros parce qu'il contient **tout le moteur** : les lots suivants ne devraient presque ajouter que des
données et des dessins.

---

## 8bis. La durée de jeu (MESURE du 15/11, `node tools/farm-sim.mjs 120 <graine>`)

Le simulateur fait jouer une joueuse raisonnable (elle ramasse, sert les commandes, nourrit, lance les machines,
sème pour sa prochaine visite, achète ce qui s'ouvre, dégage la friche), avec le contenu de la section 7.
Moyenne de 4 tirages ; « j10 » = le dixième jour.

| profil | temps de jeu par jour | niveau 5 | niveau 10 | niveau 15 | pont terminé | heures de jeu jusqu'au niv. 15 |
|---|---|---|---|---|---|---|
| Posée (2 visites) | 25 min | j3 | j12 | **j44** | j47 | ~18 h |
| Régulière (4 visites) | 45 min | j2 | j9 | **j30** | j32 | ~22 h |
| Accro (11 visites) | 2 h 45 | j2 | j5 | **j15** | j19 | ~41 h |
| Accro + tous les boosters du plafond | 2 h 45 | j2 | j5 | **j15** | j19 | ~41 h |
| Accro + boosters **sans plafond** (pour comparer) | 2 h 45 | j1,5 | j2,6 | **j8** | j8 | ~22 h |

Ce que ça dit :
- **Le lot 1 dure environ un mois** en jouant 4 fois par jour, un mois et demi en jouant 2 fois.
- **Jouer plus va plus vite, mais rapporte moins par minute** : l'accro joue 3,7 fois plus longtemps chaque jour,
  mais ne va que 2 fois plus vite. C'est le rythme des commandes (la moitié de l'XP) qui freine, et on ne peut pas
  l'acheter.
- **Le plafond quotidien des boosters suffit** : tout acheter chaque jour ne change presque rien.
- Le premier jour, on atteint le niveau 4 ou 5 : de quoi avoir le Moulin, les poules et le Fournil.

À remesurer **après tout changement de contenu ou de prix**. Depuis le lot 1, le simulateur lit les tables de
`src/games/farm/data/` et les prix des commandes du jeu (son joueur modèle reste le sien). MESURE du 15/11 au soir,
graines 1 à 4, avec le contenu codé (le coffre du jour rapporte aussi 10 × niveau Éloisettes) : niveau 15 à j43-44
(posée), j28-29 (régulière), j14-16 (accro), j14-15 (accro + plafond), j7 (sans plafond). Ce qui n'est pas modélisé : les achats de
déco (ils ralentiront les joueuses qui décorent beaucoup), les quêtes de l'histoire (petites récompenses).

### La joueuse qui décore (MESURE du 15/11 au soir : niveaux sur les graines 1 à 4, paliers de Charme sur 1 et 2)

Le simulateur compte maintenant les **coups de cœur** (1 commande sur 8 dès le niveau 2 : Éloisettes doublées et un
colis), le **Charme** (commandes mieux payées, Gaston plus souvent), les **trésors** des colis posés dès qu'ils
arrivent (ils sont gratuits), et des profils qui mettent une part de ce qu'ils gagnent dans la déco : « mélange »
achète chaque déco à tour de rôle (on décore pour le joli), « chemins » achète le plus de charme par Éloisette.
Les décos ne prennent jamais plus de 40 % des terres.

| profil | niveau 15 | Charme 300 (« Ferme de rêve ») atteint |
|---|---|---|
| Posée | j41-44 | j9-11, **sans rien acheter** |
| Posée, 30 % en déco | j44-45 | j11 |
| Régulière | j29 | j9-12, **sans rien acheter** |
| Régulière, 15 % en déco | j27-30 | j5-7 |
| Régulière, 30 % en déco | j28-29 | j4-8 |
| Régulière, 50 % en déco | j31-32 | j9-10 |
| Accro | j14-15 | j7 |

Ce que ça dit :
- **Décorer ne coûte presque rien en durée** : jusqu'à 30 % des gains dans la déco, aucune différence mesurable ;
  à 50 %, 2 à 3 jours de plus sur un mois. Le Charme ne fait presque pas avancer non plus : il paie des Éloisettes,
  et c'est l'XP (le rythme des commandes) qui freine. Les coups de cœur, idem.
- **PROBLÈME (corrigé, voir plus bas) : le Charme ne récompensait pas la déco.** Toutes les joueuses finissaient « Ferme de rêve » en une à deux
  semaines sans acheter une seule déco (charme 700 à 1 900 en fin de lot, pour un dernier palier à 300) : chaque
  trésor compte, **doublons compris** (un nain 15, une arche 30, une fontaine 60), et il en tombe un tous les 4 colis
  environ. Second défaut : un chemin à 2 🌰 donne 1 de charme comme une barrière à 5 (plancher de 1), cinq fois plus
  rentable qu'une mare.
- **DÉCIDÉ par Flo le 15/11 et codé** (`totalCharm`, `data/charm.ts`) : un trésor ne compte que pour son premier
  exemplaire, une déco achetée rapporte exactement un dixième de son prix (un chemin 0,2, une mare 15 ; le total est
  arrondi en dessous). MESURE après, graines 1 à 4 : sans rien acheter, charme 105-165 (« Ferme charmante » au mieux,
  les trésors seuls) ; avec 15 à 30 % en déco, « Ferme de rêve » vers j8-11 (j11-15 pour une posée) ; à 50 %, j16-22 ;
  les chemins seuls n'y arrivent plus. Niveau 15 : j42-44 (posée), j28-30 (régulière, avec ou sans 30 % de déco),
  j31-32 (50 % de déco), j14-16 (accro). Dans la Boutique, un trésor déjà posé affiche « +0 : déjà sur la ferme ».

---

## 9. Les outils

- **Simulation de progression** (`node tools/farm-sim.mjs [jours] [graine]`, FAIT le 15/11) : 10 profils de
  joueuse (dont 5 qui décorent) et le jour où chacune atteint chaque niveau et chaque palier de Charme.
  `FARM_DETAIL=1` détaille d'où viennent l'XP et les Éloisettes, `ALL_LEVELS=1` montre tous les niveaux,
  `XP_TABLE="15,30,..."` essaie une autre table d'XP. Le Charme y suit la règle du jeu (`totalCharm`).
- **Planche des dessins** (extension de `tools/preview.mjs`) : tous les sprites de la ferme sur une image,
  pour les relire d'un coup.
- **Mode test** : `MINUTE_MS` à 1 seconde, et des boutons de triche locaux (comme le casino), à `false` avant
  chaque publication.

---

## 10. La structure du code (telle que codée le 15/11)

```
src/games/farm/
  data/            le contenu, un fichier par famille (ids stables, ajout en fin de liste)
    types.ts       ids, Unlock, Reward, FarmEvent, Objective
    items.ts  crops.ts  animals.ts  machines.ts  placeables.ts (bâtiments, arbres, décos, friche)
    land.ts  levels.ts  people.ts  quests.ts  projects.ts  daily.ts  medals.ts  boosters.ts
  fonts/           Fredoka (OFL, licence à côté), embarquée pour le hors-ligne
  farmSave.ts      le bloc 'farm' de la sauvegarde, sa version, ses migrations
  farmTime.ts      MINUTE_MS et les heures lisibles
  farmProduction.ts  le moteur des sources de production (semer, nourrir, file, ramasser)
  farmMap.ts       la grille, les parcelles, la friche, poser / déplacer / ranger
  farmOrders.ts    le tableau de commandes
  farmProgress.ts  XP, niveaux, isUnlocked, événements -> quêtes, projets, tâches, médailles
  farmBoosters.ts  boosters : stock, achat, effets
  farmJoins.ts     les pièces qui se raccordent (barrière, portillon) : skins, voisins, tronçon (section 16)
  farmScene.ts     le canvas : caméra, dessin, toucher et glisser
  farmVillage.ts   les villageois et Gaston sur la route (section 15), dessinés par la scène
  farmPaths.ts     les cases où l'on marche et le chemin le moins cher entre deux cases (section 22)
  farmStrollers.ts les promeneurs : visites, arrêts devant les décos, pourboire, option (section 22)
  farmArt.ts       les dessins (et son moteur de sprites, exporté)
  farmArtLot3.ts   les décos du lot 3, muret et porte ronde (section 27)
  farmStyles.ts    styles de bâtiments et de décos : qui peut porter quoi, acheter, porter (sections 26, 27)
  farmPeopleArt.ts les villageois en pied (côté, face, dos) et le vélo de Gaston
  farmHud.ts       bandeau et barre du bas
  farmPanels.ts    grange, commandes, quêtes, boutique, bulles
  farmScreen.ts    l'écran #/ferme : aiguille les touchers, fiches, bulles, et chaque action du joueur
  farmFeedback.ts  chiffres qui flottent, produits qui volent à la grange, pluie d'Éloisettes, bandeaux
  farmDialogs.ts   les cartes au milieu de l'écran, une à la fois (niveau, quêtes, aide, absence, colis)
  farmEditor.ts    le mode Aménager et la pose d'un objet acheté
  farmSeedSwipe.ts semer en glissant une graine de la rangée
  farmGateCall.ts  la pastille « X t'attend à l'entrée » quand la cour est hors de l'écran
  farmTestBar.ts   la barre TEST (seulement si CASINO_TEST_BUTTONS)
  farmHelp.ts      le tuto
```

`farmScreen.ts` a été découpé le 15/11 au soir (1 176 lignes -> 670) : ce qui se montre est sorti dans les fichiers
`farmFeedback`, `farmDialogs`, `farmEditor`, `farmSeedSwipe`, `farmTestBar` ; l'écran garde l'aiguillage et les
actions. Restent gros : `farmArt.ts` (~2 400 lignes de dessins) et `farmScene.ts` (~1 200).

La logique (`farmProduction`, `farmMap`, `farmOrders`, `farmProgress`, `farmBoosters`) ne touche jamais à l'écran :
elle se teste et se simule seule.

---

## 11. Décisions du 15/11 (anciennes questions ouvertes)

1. **La déco** est purement décorative au début ; le « Charme » pourra venir plus tard.
2. **Les graines** se paient en Éloisettes.
3. **On peut tourner les objets** (section 4.2).
4. **Des sons dès le lot 1** (récolte, pièces, niveau…, avec le kit du casino), à enrichir ensuite.
5. **Une grande tuile à part sur l'accueil**, comme la Maison.
6. **Le jeu doit durer, pas se finir en payant** : plafond quotidien de la boutique de boosters (4.8), durée mesurée
   en 8bis.

---

## 12. Ce que le lot 1 a tranché en le codant (15/11)

- **Le terrain** : la carte de 24 × 24, les 4 parcelles du centre au départ. Le ruisseau descend la colonne 18
  entre les lignes 5 et 18 puis repart vers l'est en haut et en bas : il entoure **la rive** (parcelles 7 et 11),
  que le vieux pont (cases 18,11 et 18,12) ouvre ; ses deux terrains coûtent 1 000 🌰 chacun, sans niveau.
  Les autres terrains : le prix et le niveau suivent le **nombre déjà acheté** (100 niv. 3, 200 niv. 4…), pas la
  parcelle. Un panneau sur chaque terrain voisin à vendre.
- **La friche de départ** : 20 obstacles tirés toujours pareil (graine 77) hors du centre ; 10 par terrain acheté.
  Le gros rocher donne toujours un booster ; un buisson parfois 2 à 6 🌰.
- **La ferme neuve** : 50 🌰 et 6 champs de blé **déjà mûrs** : la première quête commence par récolter.
- **Les machines** : la file ne compte que ce qui est en cours ; ce qui est fini attend sur le plateau sans limite
  et ne bloque rien. Toucher une machine dont le plateau est plein ramasse ; sinon sa bulle s'ouvre.
- **Les enclos** : toucher ramasse ce qui est prêt, sinon nourrit tous ceux qui ont faim (s'il y a de l'aliment),
  sinon ouvre la bulle. Un nouvel animal arrive affamé. Un enclos de chaque sorte au lot 1 (`maxCount` 1).
- **Le sablier** : sur une machine, toute la file avance d'une heure ; sur un enclos, **chaque animal occupé**
  gagne une heure (le simulateur ne le compte que par animal : plus généreux en vrai, plafonné à 3 par jour).
- **Les décos** : seule une déco **achetée** compte pour les quêtes et la médaille « Décoratrice » (ranger puis
  reposer ne compte pas). Poser un champ ou une déco propose aussitôt le suivant juste à côté.
- **Les quêtes** : 30 quêtes jusqu'au niveau 15 (+ la rive), deux ouvertes au plus, dans l'ordre de
  `data/quests.ts` ; une quête d'objets se compte **à partir de son ouverture**, une quête « avoir » (`own`) lit la
  ferme telle qu'elle est.
- **Les tâches du jour** : tirées par la date (les mêmes toute la journée), parmi celles que la ferme peut faire ;
  payées d'elles-mêmes, le coffre s'ouvre d'un bouton.
- **Les médailles** : 9 (cultures, œufs, lait, fabrications, commandes, friche, décos, noisetiers, Éloisettes
  gagnées), payées d'elles-mêmes à chaque palier.
- **Les boosters gagnés ailleurs** : un niveau fini dans un autre jeu donne une chance sur 3, deux par jour au plus,
  seulement si la ferme a déjà été ouverte (`rollGameBooster`, appelé par `companion/reward.ts`).
- **Les villageois** : les 4 de l'histoire + Jules, Capucine, Gaston, Mme Pivoine, qui passent commande.
- **La police** : Fredoka (SIL OFL 1.1, Google Fonts), le seul sous-ensemble latin, embarquée dans le projet avec sa
  licence (`src/games/farm/fonts/OFL.txt`).

À regarder au premier vrai test (non vérifié sur téléphone) : la lisibilité des pousses (« sprout » se voit peu sur
la terre), le pincement à deux doigts, la place des bulles sur un petit écran, le son.

### Premier test de Flo sur téléphone (15/11 au soir)

- **Les graines** : plus de bulle au-dessus du champ (elle cachait les champs). Une rangée de graines s'ouvre en bas,
  au-dessus de la barre : par l'onglet « Graines », ou en touchant un champ vide (qui devient le champ choisi).
  On fait glisser une graine sur les champs vides ; toucher une graine sème le champ choisi.
- **Pas d'étiquettes sur la carte** (« Terrain » partout cassait le côté mignon) : seuls les panneaux en bois
  dessinés, qu'on touche pour leur prix ; le vieux pont se touche directement.
- **Passe graphique** (critique de Claude validée par Flo) : sol plus chaud et varié, lisière organique de la ferme,
  forêt dense tout autour de la carte (marge `GROUND_MARGIN` de 6 cases), fougères dehors et ronces sur les buissons
  à dégager, ombre sous tout objet posé, champs voisins raccordés en une parcelle labourée, papillons, ombre
  d'oiseau, blé mûr qui ondule, fumée des cheminées qui travaillent, reflets du ruisseau (tout se coupe avec
  « réduire les animations »), boutons latéraux plus petits, noisette peinte sur les panneaux.
- **Sortir de l'achat d'une déco** (retour de Flo) : le bouton n'est plus dans le bandeau du haut, loin du pouce et
  vert comme « Acheter », mais dans la rangée sous l'objet, à gauche : « Annuler », puis « Fini » dès qu'un objet
  est posé (on pose souvent en rangée). Le bandeau ne garde que la consigne.

---

## 13. Le côté « ça pète » et les colis de Gaston (15/11 au soir, demande de Flo : gacha, envie d'y retourner)

**Les effets** (plan A) : grains qui jaillissent à la récolte, compteur « ×N ! » qui grandit pendant un glissé de
récolte (avec la note qui monte), pluie d'Éloisettes vers la bourse quand on livre une commande, confettis au passage
de niveau et sur les colis épiques/légendaires, un cœur quand on touche un enclos, « bientôt : … » sous la barre d'XP
(ce que le niveau suivant ouvre). Rien ne clignote ; seulement des déplacements et de la transparence.

**Les colis** (plan B, `data/parcels.ts`, `farmParcels.ts`) :
- Gaston passe toutes les **4 h** ; la boîte aux lettres garde **3 colis** au plus de ses tournées (il revient une
  tournée après qu'elle a de la place). Chaque **niveau** et le **coffre du jour** donnent aussi un colis (ceux-là
  rentrent toujours). Une ferme neuve, ou d'avant les colis, reçoit **un colis de bienvenue**.
- Ouvrir : le colis tremble au toucher, puis s'ouvre dans la couleur de sa rareté. Raretés : commun 62 %, rare 28 %,
  épique 8,5 %, légendaire 1,5 % ; **jamais 10 colis de suite sans un rare au moins** (`PITY`).
- Contenu : commun = Éloisettes (20 + 10 × niveau) ou petits boosters ; rare = arrosoir, lot de boosters, ou une déco
  rare (nain de jardin, bottes de foin, table à thé) ; épique = arche fleurie, balançoire, poule rousse, vache à
  taches roses ; légendaire = fontaine dorée, poule dorée.
- **Les trésors** (décos et animaux rares) se trouvent d'abord dans un colis : ils remplissent l'**album** (onglet des
  Quêtes), qui montre en silhouette ce qui manque. **Une déco-trésor trouvée s'achète ensuite** dans la Boutique,
  autant de fois qu'on veut, en Éloisettes (demande de Flo, 16/11 : la déco est faite pour être posée en plusieurs
  exemplaires) : rare 60, épique 150, légendaire 400 (`data/placeables.ts`) ; les copies ne rapportent pas de charme
  (règle du premier exemplaire). Avant, un trésor posé laissait un « Acheter » à 0 🌰 sur le fantôme suivant (copies
  gratuites à l'infini). Les animaux rares restent introuvables ailleurs que dans les colis. Un animal rare va dans l'enclos de son espèce s'il y a de la place, sinon
  il attend dans la Boutique (onglet Animaux) ; il donne parfois un produit de plus (30 %, 50 % pour la poule dorée).
- **Les colis ne s'achètent pas** avec les pièces du site : la ferme ne doit pas s'acheter.
- MESURE (simulateur, graines 1 à 4, colis ouverts à chaque visite) : la durée ne bouge presque pas (niveau 15 à
  j43-44, j28-30, j14-16) : les colis font plaisir sans raccourcir le jeu.

Prochaines idées notées, non faites : récoltes dorées rares (album), cadeau de première visite du jour (calendrier
de 7 cases qui ne se perd pas), visiteurs spéciaux, musique (Flo peut en générer avec Suno).

### Musique et volumes (15/11 au soir)

Quatre morceaux générés par Flo avec Suno (offre payante) : deux pour le jour (7 h à 19 h), deux pour le soir,
joués l'un après l'autre avec un fondu de 2,5 s (`farmMusic.ts`, provenance dans `src/games/farm/music/CREDITS.md`).
Convertis des WAV d'origine (20 Mo) en MP3 96 kb/s (1,3 Mo chacun) avec lamejs, hors du projet. La musique passe par
Web Audio : sur iPhone, Safari ignore le volume d'un élément audio. Elle démarre au premier toucher (règle des
navigateurs) et se met en pause quand l'onglet est caché. Le menu « ⋯ » a deux curseurs : **Musique** (propre à la
ferme) et **Effets** (le volume du kit de sons, valable pour tout le site ; 0 = coupé).

### Zoom continu (15/11 au soir, demande de Flo)

Le zoom n'est plus à deux crans : le pincement suit les doigts (le point entre eux reste sous eux, on zoome et on se
déplace d'un même geste), la molette zoome autour du curseur, et le bouton du menu glisse en douceur entre vue
proche (12 cases) et vue d'ensemble (22). Les pixels ne sont plus à l'échelle entière : sur téléphone (2 à 3 pixels
d'écran par point) ça ne se voit pas. La forêt autour de la carte passe à 12 cases (`GROUND_MARGIN`) et le dézoom
s'arrête avant d'en sortir.

---

## 14. Deuxième autocritique, tout validé par Flo (15/11 au soir)

- **Batterie** : la carte ne se redessine plus 60 fois par seconde quand rien ne bouge. Pleine vitesse pendant un
  geste et 3 s après, ou tant qu'une particule vole ou que le zoom glisse ; 20 images/s quand la ferme vit seule
  (animaux, papillons) ; 8 après une minute sans toucher ; 1 page cachée (`farmScene.schedule`). Toute action
  (`commit`) réveille la carte.
- **Netteté** : après un pincement, la molette ou le bouton, le zoom se pose sur l'échelle la plus proche où un
  pixel du dessin couvre un nombre entier de pixels d'écran : fluide pendant le geste, net au repos.
- **PC** : barre de niveau limitée en largeur, onglets resserrés au centre, main au survol de ce qui se touche,
  clavier : flèches, ZQSD ou WASD pour se déplacer (Maj = plus loin), + et - pour zoomer, Échap ferme ce qui est
  ouvert (bulle, graines, fiche, Aménager).
- **Commandes** : plus variées (panier de 0,45 à 1,55 fois la taille habituelle, même moyenne ; un plafond tiré de
  4 à 12 par produit), chaque villageois dit un petit mot (`people.ts`), et dès le niveau 2, **une commande sur 8
  environ est un « coup de cœur »** : Éloisettes doublées et un colis de Gaston.
- **Gaston se présente** au premier colis, avant qu'on l'ouvre.
- **« Pendant ton absence… »** : après 20 min d'absence, une carte dit ce qui a mûri, produit, été fabriqué,
  donné, les colis déposés, les nouvelles commandes et les nouvelles tâches du jour.
- **Le Charme** (`data/charm.ts`) : chaque déco posée ajoute du charme (un dixième de son prix depuis le 15/11 au
  soir, voir 8bis ; trésors : rare 15, épique 30, légendaire 60, **le premier exemplaire seulement** ; les décos
  rangées ne comptent pas). Six paliers, de « Ferme toute
  simple » à « Ferme de rêve » (0, 20, 50, 100, 180, 300) : Gaston passe toutes les 4 h puis jusqu'à 2 h 45, et les
  commandes paient jusqu'à +15 %. Affiché dans la Boutique (onglet Déco, « +N de charme » sur chaque carte) et dans
  le bandeau d'Aménager.
- **Le soir à l'écran** : lumière dorée vers 18 h 30, bleutée la nuit (21 h 30 à 5 h), rose à l'aube ; les
  lanternes brillent la nuit et les papillons deviennent des lucioles. L'interface n'est pas teintée. TEST : bouton
  « Heure +3 h ».
- **Album** : médaille « Collectionneuse » à 3, 6 et 9 trésors (l'or à l'album complet).
- Non modélisé dans le simulateur : coups de cœur et Charme (ils accélèrent un peu une joueuse qui décore).

### Troisième autocritique (15/11 au soir)

- **La nuit suit la saison** : lever et coucher du soleil calculés au jour de l'année (environ 17 h 15 en décembre,
  21 h 50 en juin, `sunHours` dans `farmScene.ts`) ; doré juste avant le coucher, bleu nuit 1 h 30 après ; nuit
  plus marquée qu'avant.
- **La boîte aux lettres est garantie** : une ferme sans case libre la reçoit à l'entrée, juste hors de ses terres.
- **Premier lancement** : l'aide prend le style de la ferme (plus le rose du site), plus courte, puis Marthe.
- **`node tools/farm-check.mjs`** : 17 vérifications (19 depuis le village, section 15) de la logique sans écran (sauvegarde et migration des vieilles
  fermes, boîte aux lettres d'une ferme pleine, rien ne se chevauche, champ / machine / enclos, règle de pitié,
  raretés, races alignées, album, boîte qui ne dépasse pas 3, commandes). À lancer après chaque changement de logique.

---

## 15. Le village sur la carte (15/11 au soir)

- **La route du village** monte de la forêt, au sud, par la colonne 12 (`ROAD_COLUMN`, `data/land.ts`) et s'arrête au
  bord sud de la ferme, où elle s'élargit en une petite cour (`gateTile`, `farmMap.ts`). Au sud parce qu'un téléphone
  tenu droit montre toujours le bord sud de la ferme ; à l'ouest, l'entrée tombait juste hors de l'écran. Quand on
  achète le terrain du sud, l'entrée descend avec le bord. Rien de sauvage ne pousse sur la route ni dans la cour.
- **Les villageois viennent chercher leur commande** (`farmVillage.ts`) : seulement quand elle **peut être livrée**
  (on a tout dans la grange), trois au plus à la fois, une seule fois chacun (deux commandes ne viennent jamais du
  même villageois : `rollOrder` tire parmi ceux qui n'en ont pas). Ils attendent dans la cour, face à nous, avec la
  bulle de ce qu'ils veulent (un cœur pour un coup de cœur). Les toucher ouvre les Commandes. Livrés, ils repartent
  par la route avec un panier ; si la commande ne peut plus être livrée (on a vendu ou utilisé ce qu'il fallait), ou
  qu'on la change, ils repartent les mains vides. À l'ouverture de la ferme, ceux qui peuvent être servis sont déjà
  là ; les suivants montent la route.
- **Gaston à vélo** : quand il dépose un colis pendant qu'on joue, il monte la route jusqu'à la boîte aux lettres
  (là où on l'a mise), s'arrête un instant tourné vers elle, et redescend.
- **Les dessins** (`farmPeopleArt.ts`) : les 8 villageois en pied, vus de côté, de face et de dos, deux pas de marche
  chacun, avec les mêmes cheveux, chapeaux et couleurs que leurs visages ; le vélo jaune de Gaston dans les trois vues.
- Rien n'est sauvegardé : les marcheurs se recalculent à partir des commandes. Avec « réduire les animations », ils
  apparaissent directement à leur place et Gaston ne passe pas. Un marcheur garde la carte à 20 images/s (pas de
  ralenti à 8 tant que quelqu'un marche).
- `farm-check` : 20 vérifications (+ l'entrée qui suit le bord sud, une commande par villageois, la règle du Charme).
- **La cour hors de l'écran** (sur PC, ou une fois le terrain du sud acheté) : tant que des villageois y attendent, une
  pastille au bord de la carte le dit (« Marthe t'attend à l'entrée ▼ », `farmGateCall.ts`) ; la toucher fait glisser
  la carte jusqu'à la cour (`FarmScene.glideTo`). Un doigt sur la carte reprend la main. Pour ne pas cacher la ferme
  tant qu'ils attendent, elle ne dit sa phrase que 4 s à l'arrivée d'un villageois, puis se réduit au visage, au
  nombre et à la flèche (environ 70 px) ; cachée aussi pendant une fiche, la rangée de graines et Aménager.
- **Les bulles des objets** (moulin, enclos, champ) se posent dans la carte vraiment visible, entre le bandeau du haut
  (et la quête) et la barre du bas (`visibleBand` dans `farmScreen.ts`) : au-dessus de l'objet si elles y tiennent, sinon en dessous, sinon
  du côté le plus grand, en défilant à l'intérieur. Avant, une bulle haute pouvait passer sous le bandeau.

---

## 16. Les décos qui vont ensemble (VALIDÉ par Flo le 15/11, à faire dans une conversation dédiée)

Retour de Flo : « les barrières sont moches et ne se clipsent pas ensemble » ; il veut des décos qui interagissent bien,
par exemple une torche posée SUR une barrière. MESURE du 15/11 : chaque déco est un dessin seul qui ignore ses voisines ;
la barrière n'a que deux dessins (face, profil, `fence()` dans `farmArt.ts`) qui ne se raccordent pas ; une case ne porte
qu'un objet, rien ne se pose sur un autre.

Plan validé, dans cet ordre :
1. **Raccord automatique** de la barrière, de la haie et des chemins : chaque case regarde ses 4 voisines de la même
   famille et choisit sa forme (bout, ligne, angle, T, croisement : 16 cas par masque de voisins, dessinés par code,
   poteaux aux angles et aux bouts), plus un **portillon**. La rotation manuelle n'a plus de sens pour ces familles.
2. **Décos posées sur d'autres** : un emplacement « dessus » pour de petites décos (lanterne ou torche sur un poteau
   de barrière, pot de fleurs sur un banc ou le puits, nichoir sur un poteau). Touche la donnée (une déco dit ce qu'elle
   porte et où elle se pose), la sauvegarde (un objet porté par un autre) et Aménager (déplacer le support emporte ce
   qu'il porte). Le plus gros morceau.
3. **Une passe de style commune** : mêmes bois, mêmes contours, même échelle pour barrière, banc, nichoir, brouette.

Méthode : rendu de goût, donc d'abord une planche de 2 ou 3 styles de clôtures assemblées, que Flo choisit à l'œil
(`artBoard()` de `farmArt.ts`), puis le code.

**Planche du 15/11 au soir, choix de Flo : LES TROIS, en skins.** A barrière de ranch (un poteau par case, deux
lisses), B piquets blancs « cottage » (poteau à boule aux angles et aux bouts seulement), C plessis tressé (rondins
aux angles et aux bouts). Raccord par masque de voisins (N 1, E 2, S 4, O 8) ; chaque case est un dessin de 16 x 24
sans marge, dont le bas est celui de la case ; une voisine au nord donne une lisse qui monte vers son poteau ; le
portillon a ses deux poteaux et se raccorde à l'est et à l'ouest.

**Les skins, modèle validé par Flo et codé (15/11 au soir, non joué sur téléphone).**
- Une seule « Barrière en bois » en boutique, plus un **Portillon** (15 Éloisettes, niveau 1) de la même famille.
  Chaque pièce posée garde son skin (`PlacedObject.skin`) ; sans skin = le premier de la famille (Ranch) : les
  vieilles barrières deviennent des ranchs, et leur rotation est remise à zéro au chargement.
- Les skins (`data/skins.ts`) : Ranch au niveau 1, **Piquets blancs au niveau 4, Plessis tressé au niveau 8** (choix
  de Flo : par niveau, pas par les colis). L'annonce de niveau dit « Style de barrière : … ».
- **Ne se raccordent qu'entre même skin** (`farmJoins.ts` : `joinIndex`, `joinMask`).
- **Le bouton Style** remplace « Tourner » sous une barrière : il passe au style ouvert suivant. Sur une barrière
  posée (Aménager), tout le tronçon raccordé change d'un coup (`restyleRun`) ; à l'achat, les suivantes le prennent
  (`FarmSave.lastSkins`). Un seul style ouvert : le bouton dit lequel vient et à quel niveau.
- Le portillon dans une rangée nord-sud se voit de profil : un panneau plus large que la rangée, entre deux poteaux
  courts. La pièce juste au sud d'un portillon fait monter sa lisse seulement jusqu'à son pied (`JOIN_NORTH_GATE`),
  sinon elle le cachait.
- Vérifié : `farm-check` (7 vérifications de plus, 27 au total), captures de la carte, de la planche et du mode achat.
- Publié le 15/11 au soir (commit 033e2e7, sans entrée Nouveautés, choix de Flo).
- **Fin de l'étape 1 (15/11 au soir, non joué)** : la haie et les deux chemins se raccordent aussi, chacun avec son
  espèce (familles `hedge`, `pathDirt`, `pathStone`, sans skins : `joinKey` = le skin, ou la famille quand elle n'en a
  pas). Haie : le dessus feuillu continue chez les voisines, la face avant seulement là où la haie s'arrête au sud,
  bouts arrondis. Chemins : bord usé et coins arrondis là où aucun chemin de la même espèce ne continue ; un chemin
  (objet plat) est posé pile sur sa case, sans le pixel de décalage des objets debout. Pas de bouton Tourner ni Style
  pour eux. farm-check : 37.

**Étape 2 : les décos posées sur d'autres, modèle validé par Flo et codé (15/11 au soir, non joué sur téléphone).**
- **Qui se pose dessus** (`perches`) : la Lanterne et le Nichoir (par terre, ils gardent leur pied ; posés, seule la
  tête se dessine, `perchedSprite`), et le **Pot de fleurs** (nouveau, niveau 3, 15 Éloisettes).
- **Qui porte** (`carries`) : la barrière (pas le portillon), le banc, le puits, le tas de bûches. Un seul objet par
  support. Où il s'assoit : `seatOf` dans `farmArt.ts`, par support, vue et skin. Un piquet blanc ou un plessis qui
  porte quelque chose se dessine avec un poteau (`JOIN_CARRIES`).
- **Sauvegarde** : `PlacedObject.on` = l'uid du support ; l'objet posé garde la case du support (recopiée par
  `moveObject`, seul endroit qui déplace) et n'en occupe aucune (`objectAt` l'ignore). Au chargement, un objet dont
  le support a disparu, ne porte pas ou porte déjà autre chose part au rangement (`settlePerches`).
- **Pose** : le fantôme d'un objet posable s'accroche au support libre de la case survolée (vert sur la case du
  support), sinon il va par terre. Après une pose sur un support, le fantôme suivant va sur le support libre le plus
  proche (4 cases au plus), sinon par terre.
- **Aménager** : toucher le dessin de l'objet posé le choisit (avant son support) ; déplacer un support l'emporte ;
  ranger un support le range aussi (« Banc et pot de fleurs : rangés »).
- Vérifié : `farm-check` (7 de plus, 34 au total), captures de la carte et du fantôme accroché.
- **Reste** : l'étape 3 (passe de style commune) ; d'autres objets posables ou porteurs plus tard (torche, arrosoir,
  bottes de foin comme support...).
- **Retours de Flo, faits avec l'étape 2** : un **appui long** (450 ms) sur un objet hors d'Aménager ouvre Aménager avec
  cet objet choisi, et le même doigt le fait glisser (`SceneEvents.longPress`, `FarmEditor.arrange`). Sur un support
  qui porte quelque chose, l'appui long sur le dessin de l'objet posé prend l'objet posé. Le bouton **Fini**
  d'Aménager quitte le bandeau du haut pour le bas de l'écran, au-dessus des onglets ; le bandeau ne garde que la
  consigne, et les boutons d'un objet choisi s'arrêtent au-dessus de Fini.

**Étape 3 : l'overhaul graphique, validé par Flo et fait (15/11 au soir, non joué sur téléphone).** Retour d'Éloïse et
de Flo : « la fontaine ultra légendaire est un peu moche », puis « à appliquer sur TOUT ».
- **La fontaine** : la « royale » choisie sur planche (A, contre B en cœur) : grand bassin rond à panneaux bordé d'or,
  vasque haute, cygne doré dont le jet retombe dans la vasque, deux cascades, nénuphars et pièces.
- **L'eau ne prend plus de contour** : `sprite(..., glaze)` peint une couche après le contour (jets, cascades, reflets
  de la mare) ; sinon un filet d'eau d'un pixel devenait une chaîne de perles.
- **La recette commune** (« boîte à outils » en tête des bâtiments dans `farmArt.ts`) : une seule lumière en haut à
  gauche, 3 ou 4 tons par matière (`Tones`), toits en tuiles écailles (`tiledRoof`) avec un avant-toit épais et son
  ombre (`eave`), pignons à bordures claire / sombre (`tiledGable`), pierres chaudes taillées (`stones`), fenêtres en
  creux avec reflet et jardinière (`framedWindow`), portes en planches au haut arrondi (`plankDoor`).
- **Refaits** : les six bâtiments, face et profil (fournil à colombages, moulin à galerie, laiterie à clins blancs,
  filature, poulailler en planches, étable à foin dans le grenier et lanterne), la clôture des enclos au style ranch,
  le banc (fer forgé), le puits (toit en tuiles, seau cerclé, mousse), l'épouvantail (rapiécé, un corbeau), la brouette
  fleurie, le tas de bûches, la mare (pierres, grenouille, massettes), les parterres (bordure de cailloux), le nichoir,
  la haie (touffes, fleurs blanches), les obstacles sauvages (volume, mousse, champignon).
- **Gardés** : les trésors (dessinés avec soin dans une passe précédente), les arbres, la boîte aux lettres.
- Planches de choix : fontaines, puis fournil et moulin avant / après (validés à l'œil par Flo).

---

## 17. Le Moulin débordé : les aliments partent dans leur propre machine (GO de Flo le 16/11, à coder)

Retour de Flo et Eloise (16/11) : le Moulin est presque le seul goulot, il fait trop de choses et trop lentement.
Eloise ne veut rien de précis, « juste du contenu » : de la production, des machines, des animaux, des trucs à cliquer.

**Le calcul du 16/11** (vers le niveau 7, tout en continu) : 6 poules = 30 min de Moulin par heure, 5 vaches = 17,
le Fournil = 20 à 40 ; **70 à 90 min de travail pour 60**, avec une file de 2 places. Chaque animal du lot 2 ajouterait
son aliment au même Moulin.

**Décidé** :
- une **nouvelle machine des aliments, la Cookiterie** (nom choisi par Flo le 16/11) au **niveau 2**, avec les
  poules : **Cookie pour poules**, puis **Cookie pour vaches** (niv. 6), puis un cookie pour chaque animal à venir.
  Seuls les noms affichés et les icônes changent (un cookie rond avec la tête de l'animal dessus, simple : idée de Flo du 16/11) ; les ids `chickenFeed` / `cowFeed`
  restent (sauvegardes). La quête de Léon le meunier passe au Moulin (niv. 4) : qui présente la Cookiterie est à
  décider en codant ;
- le **Moulin passe au niveau 4** avec le Fournil et ne fait plus que la **farine** (plus tard : d'autres ingrédients) ;
- la quête « Le moulin de Léon » est à revoir (elle demande le Moulin puis 3 aliments pour poules) ;
- les vieilles sauvegardes gardent leur Moulin ; un aliment en cours dans le Moulin se termine ; la nouvelle machine
  s'achète ;
- **ne pas accélérer le jeu** : simulateur avant / après ; si le niveau 15 arrive nettement plus tôt (> ~10 %),
  compenser sur la table d'XP, jamais en remettant de l'attente ;
- ensuite, le **lot 2 refait autour de la production** (animaux, machines, arbres fruitiers, 2e et 3e exemplaires des
  machines, production glissée dans les niveaux 7 à 15, niveaux jusqu'à 30) : la rive passe après.

**CODÉ le 16/11 (non commité, vu en capture, pas joué sur téléphone)** :
- `cookiery` (id neuf en fin de `MachineId`), « Cookiterie », niv. 2, 40 🌰 ; Moulin niv. 4, 60 🌰, farine seule.
- Fournées de la section 18 : Cookie pour poules 4 blés + 2 maïs → 6 en 10 min ; Cookie pour vaches 3 maïs + 2 carottes
  → 5 en 15 min (1 XP la fournée). Icônes : un cookie rond, la tête de l'animal glacée dessus.
- Dessin : maisonnette au toit rose, grand cookie dans le toit, cheminée du four à gauche (fumée quand elle cuit) ; de
  profil, une enseigne-cookie pendue à une potence (sinon jumelle du Fournil).
- Quêtes : **Marthe présente la Cookiterie** (quête `cookiery`, niv. 2, après la 1re commande : la construire, faire 6
  cookies pour poules, 40 🌰 / 8 XP) ; « Des poules ! » vient après elle. **Léon arrive au niv. 4** : la quête `mill`
  (id gardé) = construire le Moulin + 2 farines (60 🌰 / 12 XP), elle absorbe l'ancienne quête « De la farine »
  (`flour`, supprimée : une sauvegarde qui l'avait l'oublie sans dommage) ; « Le fournil » vient après `mill`.
- Vieilles sauvegardes : leur Moulin reste ; un aliment en cours dedans se termine (il rend la fournée au nouveau
  compte) ; la quête de Marthe s'ouvre et les guide vers la Cookiterie, sa récompense rembourse l'achat. Cas laissé :
  une partie arrêtée au milieu de l'ancienne quête du Moulin (niv. 2-3) la voit devenir « Moulin + 2 farines » et
  attend le niv. 4.
- Tâche du jour « Fabriquer N produits » : demande la Cookiterie (plus le Moulin). Textes « se fabrique au Moulin »
  (enclos, toast, aide) → « se font à la Cookiterie ».
- **Rythme (MESURE du 16/11, graines 1 à 4, moyenne du niv. 15)** : avant posée j43,4 / régulière j29,0 / accro j15,4 ;
  Cookiterie seule j40,0 / j26,3 / j14,1 (8 à 10 % plus tôt) ; **+10 % d'XP du niv. 6 au 15** (`350 530 750 1050 1760
  3190 4070 4950 5830`) → j44,1 / j28,1 / j15,0. Écrit dans `levels.ts`. farm-check : 40.

---

## 18. Le lot 2 « production », chiffré (16/11, proposé à Flo, rien de codé)

Demande d'Eloise : « juste du contenu », de la production. MESURE du 16/11 : simulateur sur une COPIE du jeu
(toutes les tables, entrées des recettes comprises : [ferme-lot2-tables.mjs](ferme-lot2-tables.mjs), un script qui les écrit dans le `data/` d'une COPIE, jamais du jeu), graines 1 à 4, 200 jours.

### Ce qui arrive, niveau par niveau (le lot 1 en gris dans le jeu reste tel quel)

| niv. | nouveau |
|---|---|
| 2 | **Cookiterie** (40 🌰) : Cookie pour poules (4 blés + 2 maïs → 6, 10 min) |
| 4 | Moulin (60 🌰), farine seule |
| 6 | Cookie pour vaches (3 maïs + 2 carottes → 5, 15 min) |
| 8 | **Betterave** (20 min) · **Mouton** (Bergerie 350, 5 places, 2 h → laine) · cookie mouton |
| 9 | **Sucrerie** (250) : sucre (2 betteraves, 20 min) |
| 10 | **Cochon** (Porcherie 450, 3 h → truffe) · **Pressoir** (300) : jus de carotte, jus de tomate |
| 11 | **Confiturerie** (350) : confiture de fraises |
| 12 | **Abeilles** (Rucher 400, 4 colonies, 3 h → miel ; cookie abeille = 1 tournesol + 3 blés) |
| 13 | Filature avancée du 14 au 13 : pelote de laine (2 laines) |
| 14 | **Confiserie** (450) : bonbons au miel |
| 15 | sucette à la fraise, jus de fraise |
| 16 | **Chèvre** (Chèvrerie 600, 1 h 30 → lait de chèvre) · fromage de chèvre (Laiterie) |
| 17 | **Myrtille** (1 h 30) · confiture de myrtilles · tarte aux myrtilles |
| 18 | **Atelier de couture** (600) : écharpe |
| 19 | **Canard** (Mare aux canards 700, 6 places, 2 h 30 → plume) · coussin (tissu + 3 plumes) |
| 20 | **Glacier** (700) : glace à la fraise · pull |
| 21 | **Lavande** (6 h) · glace au miel |
| 22 | **Savonnerie** (800) : savon à la lavande · glace à la myrtille |
| 23 | **Lapin** (Clapier 850, 6 places, 4 h → laine angora) |
| 24 | pelote angora · nougat · bougie au miel |
| 25 | **Crêperie** (900) : crêpes |
| 26-30 | doudou lapin, crêpes à la confiture, crêpes au miel, pizza, galette aux truffes, gâteau à étages, panier gourmand |

En tout : **+6 animaux (8), +9 machines (13), +3 cultures (11), +36 recettes (48), niveaux jusqu'à 30.** Chaque
animal mange SON cookie (cookie rond à sa tête) ; **une fournée de cookies nourrit un enclos entier** (une fournée par
enclos et par visite). Valeurs : un produit vaut ses entrées + 30 % environ (`ferme-lot2-tables.mjs`).

### Le rythme (table d'XP proposée : niveaux 6 à 15 × 1,4, puis 7 500 + 250 par niveau)

`15 30 50 80 200 450 670 950 1330 2240 4060 5180 6300 7420 7500 7750 … 11000`

| profil | niv. 15 avant | niv. 15 après | niv. 20 | niv. 25 | niv. 30 |
|---|---|---|---|---|---|
| Posée (2 visites) | j43 | **j44** | j76 | j106 | **j144** |
| Régulière (4 visites) | j29 | **j27,5** | j46,5 | j65 | **j91** |
| Accro (11 visites) | j15 | **j13** | j23,5 | j33 | **j43** |

- Sans toucher à l'XP, le lot 2 accélérait le niveau 15 de 20 à 25 % (plus de choses à vendre) : la table le compense
  (l'accro reste 13 % plus rapide, la posée et la régulière au rythme d'aujourd'hui).
- **Aucune machine ne sature** (régulière et accro, 100 jours) : Cookiterie 23-24 % du temps avec les 8 animaux,
  Filature 31-35 %, Fournil 25-34 % ; Confiserie, Glacier, Savonnerie, Crêperie peu utilisées par le joueur modèle
  (2-6 %) : à surveiller.
- La Cookiterie SEULE (sans le reste du lot 2) accélérait le niveau 15 de 7 à 11 % ; + 10 % d'XP du niveau 6 au 15
  la ramenait au rythme d'aujourd'hui.

### Ce qui coûte (les dessins)

6 animaux (et leurs vues), 6 enclos, 9 machines de face et de profil, 3 cultures (étapes de pousse), ~45 icônes
d'objets dont 8 cookies. **Découpage proposé** : lot 2a = niveaux 2 à 15 (Cookiterie, mouton, cochon, abeilles,
betterave, Sucrerie, Pressoir, Confiturerie, Confiserie), lot 2b = niveaux 16 à 30.

### VALIDÉ par Flo le 16/11 : les lots 2a et 2b, plus quatre ajouts (à chiffrer en codant)

Le simulateur ne sait jouer ni les arbres fruitiers, ni les exemplaires multiples, ni la charrette : il faut lui
apprendre (dans `tools/farmSim.ts`) en même temps que le jeu, puis mesurer. Chiffres ci-dessous = point de départ.

1. **Arbres fruitiers productifs.** Le **Pommier déco disparaît** de la boutique (décision de Flo) : le Pommier devient
   un arbre qui produit, comme le Noisetier (on touche, on ramasse, jamais replanté, quelques exemplaires).
   Proposé : Pommier niv. 9 (pommes → jus de pomme au Pressoir, tarte aux pommes au Fournil, compote), Cerisier
   niv. 18 (confiture de cerises, glace à la cerise). Les pommiers déco déjà posés (id `appleTree` gardé, jamais
   réutilisé) : à trancher en codant, proposé = changés en vrais pommiers, offerts.
2. **2e et 3e exemplaire des machines**, ouverts avec les niveaux (proposé : 2e = niveau de la machine + 6, 3e = + 12,
   prix × 2 puis × 3). C'est ce qui accélère le plus : mesurer et compenser comme au 8bis.
3. **La charrette du marché** : une grosse commande de 6 à 9 produits (3 sortes), renouvelée toutes les quelques
   heures, mieux payée qu'une commande (Éloisettes, XP, parfois un colis). Niveau d'ouverture et paie à mesurer.
4. **Races rares pour chaque nouvel animal** (mouton noir, cochon tacheté, etc.) dans les colis de Gaston, avec le
   bonus de produit des races existantes. Attention : chaque prix ajouté dans une rareté dilue les autres (l'album se
   remplit moins vite) : remesurer les chances de chaque trésor.
5. **Plus tard** (Flo) : des skins de machines.

---

## 19. Le lot 2 CODÉ (16/11, non commité, pas joué sur téléphone)

Go de Flo le 16/11 (« go lot 2 »), avec les 2a + 2b + les quatre ajouts de la fin de section 18. Entrée Nouveautés
choisie par Flo : « Refonte et lot de contenu pour la ferme ».

**Contenu** (`data/`, chiffres de `ferme-lot2-tables.mjs`) : 3 cultures (betterave 8, myrtille 17, lavande 21),
6 animaux et leurs enclos (mouton/Bergerie 8, cochon/Porcherie 10, abeilles/Rucher 12, chèvre/Chèvrerie 16,
canard/Mare 19, lapin/Clapier 23), 8 machines (Sucrerie 9, Pressoir 10, Confiturerie 11, Confiserie 14, Atelier de
couture 18, Glacier 20, Savonnerie 22, Crêperie 25), la Filature au 13 (pelote de laine), 37 recettes de la table +
les fruits (jus de pomme, tarte aux pommes, confiture de cerises, glace à la cerise), niveaux jusqu'à 30.
**24 quêtes** à la suite de l'histoire, en chaînes parallèles : Marthe (animaux), Mme Pivoine (première fois
conteuse : sucre, confitures, confiserie, glacier, crêperie, gâteau à étages), Basile (pommier, pressoir, pelotes,
couture), Rosalie (rucher, myrtilles, cerisier, lavande, savonnerie), Jules (le doudou), Capucine (le panier gourmand,
la finale du niv. 30). Tâches du jour : laine, truffes, miel, cueillir des arbres.

**Les quatre ajouts** :
1. **Arbres fruitiers** : `TREE_YIELDS` (data/placeables) remplace `HAZEL` ; Pommier niv. 9 (120 🌰, 4 au plus, 4 pommes
   toutes les 3 h), Cerisier niv. 18 (300 🌰, 4 cerises toutes les 5 h). Le Pommier déco (`appleTree`) est `retired` :
   plus en boutique ; au chargement, un posé devient un vrai pommier mûr (offert), un rangé est remboursé 90 🌰.
2. **Exemplaires des machines** : `MACHINE_COPY_LEVELS` = [0, 6, 12] après le niveau de la machine, prix × rang ;
   la Boutique dit « 2e au niv. X » et « N sur ta ferme ».
3. **La charrette du marché** (niv. 7) : objet offert près de l'entrée (comme la boîte aux lettres, `kind: 'cart'`),
   une commande de 6 à 9 objets en 3 sortes au plus, payée 2,2 × la valeur (le tableau : 1,6), 0,45 en XP, un colis
   une fois sur trois environ ; revient 3 h après, 1 h si on la renvoie ; n'expire jamais (`farmOrders.ts`).
4. **Races rares** : mouton noir, cochon tacheté, chèvre des neiges, canard mandarin, lapin bélier (épiques), reine
   des abeilles (légendaire). **Une race n'est tirée qu'une fois son animal débloqué** (`isPrizeOpen`).

**Code** : le kit de dessin sort de farmArt dans `farmPaint.ts` (moteur, palette, kit de bâtiment et d'enclos) ; les
dessins du lot 2 vivent dans `farmArtItems.ts`, `farmArtMachines.ts`, `farmArtAnimals.ts`. Plus aucun `coop` /
`cowshed` écrit en dur : un enclos se reconnaît à `kind === 'pen'` ; chaque animal a son cri (`CRIES`, farmScreen),
son allure (`GAIT`, farmScene) et son genre (`feminine`, pour « ton nouveau mouton »).

**Rythme (MESURE du 16/11, simulateur qui joue maintenant arbres fruitiers, exemplaires — achetés seulement quand
toutes les files du type sont pleines — et charrette ; graines 1 à 4)** : table d'XP niv. 6-15 = lot 1 × 1,6, puis
10 300 + 350 par niveau. Niveau 15 : posée j45 / régulière j27 / accro j13 (lot 1 : j43 / j29 / j15) ; niveau 20 :
j84 / j51 / j24 ; niveau 30 : j148 / j88 / j44 (cible section 18 : j144 / j91 / j43). Sans compensation, la charrette
et les exemplaires avançaient le niveau 30 de 8 à 16 %.

**Vérifications** : farm-check = 55, dont la cohérence du contenu (chaque ingrédient disponible au niveau de sa
recette, chaque quête demande des choses qui existent à son niveau) et les règles du lot 2.

### Autocritique du lot 2, tout corrigé avant publication (16/11, demande de Flo)
- **Vieilles sauvegardes** : `FARM_VERSION` 2 ; une sauvegarde version 1 garde la même PART de sa barre d'XP avec la
  nouvelle table (`readXp`, farmSave : 900 / 950 au niv. 9 → 1 440 / 1 520).
- **Toute l'histoire se joue** : farm-check enchaîne les 50 quêtes du niv. 1 au niv. 30 sans blocage.
- **Abeilles qui volent** (battement d'ailes, flottement, au-dessus des ruches) et **canards sur la mare** (agrandie pour 6) :
  `LOT2_PEN_AREAS` (farmArtAnimals) lu par `farmScene.yard` via `penAreaOf` ; `GAIT.flies`.
- **Fumée** : les 8 machines du lot 2 ont une cheminée. Enseigne de la Savonnerie refaite (savonnette emballée) ;
  écharpe et truffe redessinées.
- **Charrette** : si la ferme est pleine, elle se gare juste dehors, au plus près de l'entrée (`gateSpot(w, h)`, la boîte
  aux lettres en profite).
- **Bug du lot 1 trouvé en capture** : la vignette de quête restait affichée vide (et en Aménager) car son
  `display: flex` écrasait `hidden` → `.farm-quest-pill[hidden]`.
- **Sons** : `farmCries.ts` (les cris, partagés) ; bouton « Cris des animaux » dans la barre TEST ; **banc d'écoute**
  `tools/sound-bench.html` (servi par le serveur de dev seulement : http://localhost:5199/tools/sound-bench.html),
  qui joue les vrais sons du site, avec Bien / À revoir / note et « Copier mes retours ».
- farm-check = 58.

### Check UI, bugs et progression (16/11, demande de Flo)
- **UI (captures téléphone, ferme niv. 30)** : une machine à plus de 4 recettes (Cookiterie : 8, Fournil : 8 au niv. 29)
  les montre en **grille de deux colonnes** (`COMPACT_RECIPES`, farmPanels ; bouton « + » sur la ligne des
  ingrédients) : la bulle reste entière même avec deux fournées en cours. Boutique Animaux : « mange des cookies pour
  … » (l'article manquait), l'abeille agrandie. Papillons jaunes → blancs (pris pour des abeilles échappées).
  Vus corrects : Fournil, Commandes, Album (15 trésors), Graines (11), Déco (plus de Pommier déco), charrette.
- **Bugs** : l'annonce de niveau rangeait la charrette dans les « Bâtiments » → « Offerte : … » ; elle annonce aussi
  les 2e / 3e exemplaires. **Quête `cart`** (Marthe, niv. 7, après la Laiterie) : servir la charrette une fois.
  **Pommes et cerises n'étaient jamais commandées** : `orderable` ajoute le fruit des arbres possédés (jeu et simulateur).
- **Progression (MESURE du 16/11, simulateur à demande récursive : il prépare toute la chaîne d'ingrédients ; colis,
  album et races alignés sur le jeu ; graines 1 à 4)** : niv. 15 j44 / j27 / j13, niv. 30 j142 / j86 / j45 (posée /
  régulière / accro) : pas de nouvelle table d'XP. Album complet (médiane, 20 graines) : posée j120, régulière j74, accro
  j48 ; c'est le niveau du lapin (23) qui fixe la fin, pas la dilution ; poids uniformes gardés.
- **Ouvert, à trancher par Flo** :
  1. **Les Éloisettes s'entassent** (déjà vrai au lot 1, amplifié) : ~78 000 au niv. 15, ~710 000 au niv. 30 ; plus rien
     d'important à acheter après le niv. 12 environ.
  2. **Le lait est le goulot** (première cause de commandes refusées) : une seule Étable de 5 vaches pour crème, beurre,
     fromage et 3 crêpes.
  3. Les machines du lot 2 tournent peu (Crêperie 3 %, Confiserie 5-9 %) : les 2e / 3e exemplaires ne servent qu'aux
     joueuses qui produisent beaucoup.

### Décisions de Flo (16/11, après le check)
- **Plus long** : le lot 2 doit durer plus. Table d'XP refaite : niv. 6-15 = lot 1 × 1,68, niv. 16-30 = 16 300 + 550 par
  niveau. MESURE (graines 1 à 4) : niv. 15 j44 / j27 / j13 (inchangé), niv. 20 j102 / j62 / j29, **niv. 30 j196 /
  j119 / j54** (posée / régulière / accro). Après le niv. 15 : environ un niveau par semaine pour la régulière.
- **Enclos en plus** (validé, « avec limite ») : les enclos suivent la règle des machines (`COPY_LEVELS` [0, 6, 12],
  `hasCopies`, `copyLevel` ; ex-`MACHINE_COPY_LEVELS`) : Étable 2e au niv. 12, 3e au niv. 18, prix × rang, 3 au plus.
  Règle le goulot du lait.
- **Éloisettes qui s'entassent** : à traiter après quelques semaines de tests, avec des décos ou de grosses
  améliorations **extrêmement chères** (idée de Flo).

## 20. Batterie et anti-veille (16/11, demande de Flo, non commité)

- **Anti-veille sur tout le site** (`src/wakeLock.ts`, branché dans le routeur de `main.ts`) : chaque écran de jeu (tout
  sauf l'accueil) garde l'écran allumé (Screen Wake Lock) tant qu'on joue ; après **3 minutes sans toucher ni touche**
  (`PLAYER_AWAY_MS`), le verrou est rendu et le téléphone se met en veille comme d'habitude ; le premier toucher le
  reprend. Navigateur sans l'API : rien ne change. iPhone : Safari 16.4+ (en application installée, iOS 18.4+).
- **Rythme d'images de la ferme** (`farmScene`) : 60 i/s pendant 3 s après un toucher (inchangé), 15 au calme (avant
  20), 8 après 30 s (avant : après 1 min), **2 après 3 min** (le même seuil que l'anti-veille), **aucune** page cachée
  (avant 1 par seconde) ; la minuterie de la ferme (`tick`) se met en pause quand la page est cachée.
- **MESURE (ferme niv. 30, téléphone émulé)** : le calcul d'une image coûte ~0,6 ms sur PC, la vraie dépense est de
  repeindre tout l'écran ; images par seconde avant → après : calme 16 → 13, après 30 s 16 → 8, après 3 min 8 → 2,
  cachée 1 → 0. Sur 5 min sans toucher : ~35 % d'images en moins.
- Les autres jeux du site (casino, aquarium…) n'ont pas été revus : seul l'anti-veille les concerne.
## 21. Retours de test de Flo (16/11 au soir, non commité)

- **Graines au-delà de l'écran (fraises…) impossibles à faire défiler** : 1er essai (commit 9dd6618, `touch-action: pan-x` laissé au navigateur) RATÉ sur le téléphone de Flo ; en plus, la graine verrouillée et les graines trop chères étaient des boutons `disabled`, qui peuvent avaler le doigt. Refait : la rangée gère elle-même le glissé (`pressSeedRow`, farmSeedSwipe ; rangée et graines en `touch-action: none`, graines éteintes en `.is-off` + `aria-disabled`, jamais `disabled`) : le premier mouvement de plus de 8 px décide, de côté = la rangée défile (avec élan après un coup de doigt), vers le haut = la graine part semer, partout dans la rangée, graine verrouillée comprise. À la souris, glisser ou la molette. Vérifié en headless (doigt et souris, niveau 6, depuis la fraise verrouillée ; semis vers le haut intact).
- **Toucher une déco n'ouvre plus de bulle** (elle disait seulement « Aménager ») ; `decoBubble` supprimée. On la
  déplace toujours par Aménager ou un appui long.
- **La petite bulle « prêt » se touche** (cadeau de la boîte aux lettres, produit d'un enclos ou d'une machine, cookies
  à donner, commande de la charrette) : `readyBubbleAt` dans farmScene, testée avant l'objet lui-même ; le dessin et le
  toucher partagent `readyIcon` / `readyBubblePlace`. Les glissés de semis et de récolte l'ignorent (`objectAtWorld`).
- **Le Noisetier « un peu nul »** (5 à 10 Éloisettes toutes les 4 h = 4 à 7 % d'une commande ; MESURE : 0-1 % des
  Éloisettes gagnées) : il donne maintenant **35 % d'une commande moyenne de son niveau**, ±25 %
  (`TREE_YIELDS.hazel.gives.orderPercent`, `treeNuts` dans farmProduction, `orderBasket` / `averageOrderNuts` dans
  farmOrders = la seule formule de la taille d'une commande, simulateur compris). La bulle dit « environ N Éloisettes ».
  MESURE (simulateur, graine 1) : noisetiers 10-11 % des Éloisettes (posée, régulière), 5 % (accro) ; rythme des
  niveaux inchangé à un jour près ; Éloisettes en poche +10 à 15 %. Pommier et Cerisier inchangés. farm-check 60.
- **« bientôt : … » illisible dans le bandeau** (MESURE : 95 px de texte sur un téléphone de 360 px ; un niveau ouvre
  2 à 8 choses, le bandeau n'en montrait qu'une) : le bandeau dit seulement « X / Y XP » ; le TOUCHER ouvre la fiche
  « Au niveau N » (`FarmDialogs.nextLevel`) : XP restante, récompense, tout ce que le niveau ouvre (`unlocksAt`).
- **La Laiterie ne montrait pas qu'elle travaille** (pas de cheminée, donc pas de fumée) : cheminée de pierre en face et
  en profil, et sur la Filature de profil (`stoneStack` dans farmArt, `CHIMNEYS`). Toutes les machines fument
  maintenant en travaillant, le Moulin tourne ses ailes.
- **Boutique, Bâtiments** : dans l'ordre du niveau qui les ouvre (tri stable : l'ordre des données entre égaux).
- **Premiers niveaux trop rapides** (Flo niv. 8 en un jour, Eloise niv. 6 en une soirée : 2 à 3 fois plus vite que le
  profil accro du simulateur, qui SOUS-ESTIME donc le rythme réel ; la durée du lot 2 annoncée est sans doute trop
  optimiste) : XP des niveaux 5 à 10 DOUBLÉE (400, 1 100, 1 620, 2 280, 3 200 ; 1 à 4 inchangés = les premières
  minutes ; 10 et plus inchangés). MESURE (graines 1 à 4, posée / régulière / accro) : niv. 8 j8 → j12-14 / j6 → j8-9 /
  j3-4,5 → j4-6 ; niv. 10 j13 → j22 / j9,5 → j14,5 / j5 → j7,5 ; niv. 15 j43 → j52 / j27 → j32 / j13 → j15 ; niv. 30
  j194 → j206 / j118 → j124 / j55 → j56. Une partie en cours garde son XP : la barre s'allonge.

## 22. Les promeneurs (idée de Flo du 16/11, publiée le 16/11 (39d65fd), correctif visites longues + marche fluide le 16/11 soir)

Des villageois viennent visiter la ferme et s'y promènent, de préférence sur les chemins.

- **Pourquoi** : la ferme vit sans effort ; les chemins servent enfin ; surtout, le **Charme devient visible** (Eloise
  se fiche des décos parce qu'elles ne *font* rien) : une ferme plus charmante attire plus de promeneurs, qui s'arrêtent
  devant les décos.
- **Combien** (`CharmStep.strollers`, `data/charm.ts`) : 1 / 2 / 2 / 3 / 3 / 4 promeneurs à la fois, de « toute
  simple » à « de rêve ». Les trésors seuls mènent à « charmante » (3) ; le 4e se gagne en achetant des décos. Un
  nouveau arrive 20 à 40 s après le précédent, jusqu'au plafond ; à l'ouverture de la ferme, la moitié (arrondie au-dessus)
  est déjà devant une déco. Le Charme qui baisse ne renvoie personne : les suivants ne viennent pas.
- **Qui** : les 7 villageois sauf Gaston (il reste le facteur à vélo) ; jamais quelqu'un déjà sur la carte pour une
  commande, ni quelqu'un dont la commande peut être livrée. Si sa commande devient livrable pendant sa promenade, il
  rejoint la cour par les chemins et devient le villageois qui attend (`FarmVillage` le reprend : `release`).
- **Trajets** (`farmPaths.ts`) : case par case, en quatre directions (les trois vues des dessins) ; chemins, cour et
  pont coûtent 1, l'herbe 3 (un chemin est pris tant qu'il n'est pas trois fois plus long) ; bloqué : tout ce qui est
  posé au sol (bâtiments, champs, enclos, arbres, décos, friche, boîte aux lettres, charrette), l'eau, les terres pas
  achetées ; le portillon se traverse, le pont une fois construit. Quelque chose posé en travers du chemin pendant la
  marche : il recalcule.
- **Arrêts** : 3 décos par visite (moins si la ferme en a moins ; pas les chemins, barrières, haies), tirées au sort
  selon leur Charme (la mare et les trésors plus souvent qu'un parterre), la plus proche d'abord ; jamais deux promeneurs
  devant la même. Il se place au sud, de dos, face à la déco (centré sous une déco de 2 cases si tout le côté est
  libre) ; sinon à côté, de profil, tourné vers elle ; sinon derrière. **Arrêt de 110 à 140 s** (15-25 s jusqu'au
  correctif du 16/11 soir : retour de Flo « ils arrivent en masse, c'est un farm de monnaie » ; il voulait des visites
  de plusieurs minutes, « plutôt 6 que 5 ») ; un cœur monte au-dessus
  de sa tête avec la chance Charme ÷ (Charme + 10) du Charme de la déco (mare 60 %, trésor 86 %, parterre 11 %). Ferme
  sans déco : il va sur deux cases au hasard près de la cour (sur un chemin s'il y en a) et repart.
- **Toucher un promeneur** : un cœur et un petit bruit ; la première fois, **3 % d'une commande moyenne de son
  niveau** (`strollerTip` : 1 au niveau 1, 5 au niveau 10, 10 au niveau 20) qui flotte « +N » au-dessus de lui. Une
  seule fois par promeneur. Pas d'XP (le rythme des niveaux vient d'être ralenti, section 21). Les villageois de la cour
  passent avant, puis les promeneurs, puis les objets.
- **Option** (demande de Flo) : « Promeneurs » dans le menu ⋯ (case à cocher, cochée par défaut), gardée sur
  l'appareil comme le volume de la musique (`localStorage` `farm-strollers`). Décochée, ceux qui sont là rentrent.
- **Batterie et fluidité** (correctif du 16/11 soir, retour de Flo : « ils ne se déplacent pas assez smooth, comme
  s'ils laggaient ») : à 15 i/s un pas de 20 px/s arrondi au pixel faisait 1, 1, 2 pixels, et à 8 i/s (après 30 s sans
  toucher) des sauts de 2-3 pixels. Désormais, tant que quelqu'un marche (promeneur ou villageois des commandes) et
  que le joueur est là, la scène regarde chaque rafraîchissement de l'écran mais ne dessine que quand un marcheur
  change de pixel ou de pas (`stepKey`, `placed()` / `Placed` dans `farmPeopleArt`) : un pixel toutes les 50 ms,
  régulier. Une pose nouvelle (assis…) doit entrer dans `pose`, sinon elle ne se redessine pas. Après 3 min sans
  toucher (`PLAYER_AWAY_MS`), 2 i/s comme avant et personne de nouveau ; ceux qui sont là finissent leur visite.
  « Réduire les animations » : ils apparaissent devant leur déco et disparaissent.
- **MESURE (16/11 soir, correctif, trois heures de `FarmStrollers` sur la ferme de `farm-check`, 3 graines)** : arrêts
  de 110 à 140 s → visite de **5,9 min** en moyenne (4,3 à 7,6), 20 visites par heure pour 2 places (au lieu d'environ
  70) ; quelqu'un marche 18 % du temps. Simulateur (`STROLLER_VISIT_MINUTES` 5,9) : promeneurs **1 à 3 % des
  Éloisettes** (au lieu de 6 à 10 %).
- **MESURE images (16/11 soir, ferme de la maquette, sonde section 20 qui compte les images DESSINÉES)** : toucher
  60/s, calme 13/s, après 30 s 8/s, après 3 min 2/s (inchangés quand personne ne marche) ; pendant une marche
  23-24 images dessinées par seconde, écart médian 50 ms, calcul 12 ms/s au lieu de 7.
- **MESURE (16/11, une heure de `FarmStrollers` sur la ferme de la maquette)** : avec des arrêts de 6 à 12 s et 2-3
  décos (la première version), une visite durait ~1 min et 3 ou 4 places donnaient le même nombre à l'écran (2,1 en
  moyenne) : le dernier palier ne se voyait pas. Avec 3 décos et 15-25 s : visite ~1 min 45, **1,0 / 2,0 / 2,9 / 3,3**
  promeneurs présents en moyenne pour 1 / 2 / 3 / 4 places, 35 / 72 / 102 / 120 visites par heure.
- **MESURE (simulateur, graine 1, elle touche TOUS les promeneurs qui passent pendant qu'elle joue = le maximum)** :
  promeneurs 6 % des Éloisettes (posée, régulière), 7 % (régulière qui décore à 30 %), 10 % (accro) : autant que les
  noisetiers. Rythme des niveaux inchangé à un ou deux jours près (le hasard des colis bouge). `STROLLER_TIPS=0` les
  retire du simulateur.
- **MESURE batterie (ferme niv. 10 de la maquette, téléphone émulé, sonde de la section 20)**, avant → après :
  images par seconde **identiques** (après un toucher 60 → 60, calme 13,1 → 13,0, après 30 s 7,9 → 7,9, après 3 min
  2,0 → 2,0, cachée 0,3 → 0,3) ; le calcul d'une image passe de ~0,6 à ~0,7 ms (un ou deux promeneurs de plus à
  dessiner, un trajet calculé de temps en temps), toujours négligeable devant le coût de repeindre l'écran.
- **Fichiers** : `farmPaths.ts` (cases praticables, `WalkMap`), `farmStrollers.ts` (les visites, le pourboire,
  l'option), branchés dans `farmScene` (mise à jour, dessin, toucher), `farmScreen` (`thankStroller`), `farmHud`
  (l'option) ; `charmLine` dit « N promeneurs » au palier suivant quand il en ajoute. `farm-check` : 14 vérifications
  (chemin préféré, rien traversé, champs / boîte / terres non achetées bloqués, nombre par palier, pourboire, jamais
  plus que le Charme, jamais Gaston ni un villageois déjà là ni deux fois le même, jamais debout sur un objet, pourboire
  une fois, reprise par le village, la moitié à l'ouverture et personne de nouveau quand elle est absente).
- **Maquette et captures** : `drive.mjs` sur une ferme niv. 10 (chemin pavé, puits, mare, banc, parterres) ; vu en jeu :
  Pivoine devant la mare à l'ouverture, Léon devant le puits, le toucher (+5, cœur), l'option dans le menu.

### Les promeneurs font quelque chose devant les décos (planche du 16/11 soir, TOUT validé par Flo, rien de codé)

Planche : https://claude.ai/artifact/LvHHPHrtyCTxLy9gGY9fY3 (vrais sprites, poses neuves ; source dans le scratchpad,
perdue à terme : republier depuis l'artifact). Flo : « trop mignon, je suis fan de tout ». Toutes les variantes sont
gardées, donc **plusieurs animations par déco** :

| déco | seul | à deux |
|---|---|---|
| Banc | pieds qui se balancent, lit le journal | papotent (bulle « … ») |
| Bottes de foin | assis en haut (Jules surtout) | |
| Table à thé | boit une tasse | trinquent |
| Parterres | respire les fleurs (derrière le parterre, de face), papillon sur la tête, cueille une fleur et la sent | |
| Nichoir | montre l'oiseau qui tourne, jette des graines (l'oiseau descend picorer) | |
| Mare | pain aux canards (deux canards arrivent des roseaux, repartent), pêche (un poisson saute) | |
| Fontaine | jette une pièce (vœu), assis sur le rebord | |
| Puits | tourne la manivelle puis boit, se penche et chante (notes) | |
| Balançoire | se balance (face ou profil selon la rotation de la déco) | un adulte pousse un enfant |

Règles proposées (à confirmer avec le go du code) :
- **Choix** : à chaque arrêt, une animation tirée au sort parmi celles de la déco qui vont avec la situation (seul ou
  à deux) ; l'arrêt de 110-140 s peut en enchaîner **deux** (bascule vers la moitié : assis puis lit le journal).
- **À deux** : la règle « jamais deux promeneurs devant la même déco » est levée pour le banc, la table à thé et la
  balançoire (2 places) ; le second ne vient que si le premier y est déjà ; « pousser » seulement avec un enfant assis.
- **Assis SUR la déco** (banc, foin, balançoire, rebord de fontaine) : la case d'arrivée est la déco elle-même,
  exception à « jamais debout sur un objet » pour cette seule case ; ordre de dessin par les pieds, comme aujourd'hui.
- **Batterie** : chaque pose et chaque image d'effet entre dans `pose` / `stepKey` (section 22) ; un geste lent
  (une image toutes les 300-700 ms), rien de continu ; « Réduire les animations » : pose fixe, pas d'effet.
- **Découpage** : (1) poses + banc, foin, thé, parterres ; (2) nichoir, mare, fontaine, puits (oiseau, canards,
  ronds dans l'eau) ; (3) balançoire (siège qui bouge, dessin découpé en cadre + cordes + siège). farm-check à étendre
  (une seule place sauf banc/thé/balançoire, assis seulement sur sa déco, rien de nouveau quand elle est absente).

**Étape 1 CODÉE (16/11, go de Flo ; non commitée, pas jouée sur téléphone)** : règles ci-dessus appliquées telles
quelles.
- `farmPeopleArt` : `posedSprite(id, Posture)` (assis de face / de profil / jambes tendues, accroupi de face / de
  profil, debout ; un bras vers un point, un objet tenu : tasse, journal, fleur), `lapRow`, `POSED_MIDDLE` (dessin de
  15 px, le milieu du corps au même endroit, retourné ou non).
- `farmStrollerActs.ts` (nouveau) : `spotsOf` = les places de chaque déco (banc : 2 sièges, de face ou de bout selon
  la rotation ; foin : en haut ; table : à gauche et à droite ; parterre : derrière, à gauche, à droite), chacune avec
  sa case d'approche (la meilleure accessible), son point (sur un siège : le bord bas de la déco, pour être dessiné
  après elle, et `lift` jusqu'aux genoux), ses activités seul / à deux ; `doingPlaced` (le dessin selon le temps) ;
  `drawEffects` (bulle, pétales, papillon, éclat du toast), au même niveau que les cœurs.
- `farmStrollers` : la place est choisie au plan de la visite (2 places seulement si la déco a une activité à deux) ;
  une déco dont aucune place n'est accessible garde l'arrêt debout d'avant ; on repart d'un siège par sa case
  d'approche (`leave`) ; une déco déplacée ou rangée renvoie le promeneur (`stillThere`) ; le toucher et les cœurs
  suivent la hauteur du siège ; `people` dit aussi `on` (les cases de déco permises), `at` et `doing`.
- farm-check **75** : un promeneur peut être sur la case de sa déco et seulement elle ; deux seulement au banc ou à la
  table, jamais trois ; on s'assoit, on boit le thé, on va aux fleurs ; à deux, ils papotent ou trinquent ; une déco
  déplacée sous quelqu'un le renvoie.
- Vu : planche de toutes les places (banc rot 0/1/3, foin rot 0/1/3, table, 3 parterres) et en jeu (deux voisines
  trinquent à la table, 390 px). Scénarios de capture : scratchpad (perdus) ; modèle = importer
  `farmStrollerActs`/`farmArt` dans `page.eval` et dessiner chaque place comme la scène.

**Étape 2 CODÉE (16/11, « go continuer » de Flo ; non commitée, pas jouée sur téléphone)** : nichoir, mare, fontaine,
puits, d'après la planche validée (source retrouvée dans un ancien scratchpad). Une seule personne par déco (pas
d'activité à deux).
- **Nichoir** (à gauche ou à droite, sur son poteau seulement) : montre l'oiseau, qui sort et fait un tour du côté de
  la maison ; ou accroupi, jette des graines, l'oiseau descend picorer puis rentre.
- **Mare** (à gauche ou à droite) : jette du pain, deux canards viennent de l'autre bout de la mare (côté opposé au
  promeneur, donc pas toujours des roseaux quand la mare est retournée), barbotent et repartent, dessinés sans leurs
  pattes ; ou pêche (canne, fil, bouchon qui plonge, poisson qui saute, ronds dans l'eau).
- **Fontaine** : assis sur le rebord devant (deux places, jambes sur le muret, gouttes qui sautent au pied des
  chutes) ; ou à côté, jette une pièce (arc, ronds, éclat doré).
- **Puits** : à côté de la manivelle (droite de face, bout de la barre de profil, gauche si retourné), le bras levé
  vers elle autant qu'il peut (elle est dessinée haut sous le toit ; Jules n'y arrive pas tout à fait), la poignée
  tourne ; puis boit un gobelet d'eau. Ou devant, de dos, se penche et chante : des notes montent de l'eau.
- Code : `Spot` gagne `aim` (le trou, l'eau, la manivelle), `depth` (le bas du dessin de la déco) et `inFront` (le
  promeneur du puits est dessiné devant lui malgré ses pieds plus hauts). Les effets nouveaux sont des **marques**
  (`marksOf`) : une seule liste dit quand redessiner (`effectKey`) et quoi dessiner ; couche `air` par-dessus tout
  (oiseau en vol, pièce, canne), couche `deco` juste après le dessin de la déco (canards, bouchon, ronds, graines,
  oiseau qui picore, poignée), poussée par `FarmStrollers.queue` (qui reçoit maintenant le `ctx`). Les fondus vont par
  cinquièmes : quelques images, pas une par rafraîchissement. `postureRows` (farmPeopleArt) donne la hauteur d'une
  posture pour placer la main ; `waterCup` = la tasse pleine d'eau.
- farm-check **78** : nichoir et fontaine ajoutés à la ferme d'essai, les quatre décos voient leurs activités, et
  jamais un promeneur debout sur autre chose que sa déco (les 16 activités vues en 90 min simulées).
- Vu : planche des 13 places × 3 moments (scénario de scratchpad, perdu à terme : même modèle que l'étape 1, avec
  `spotsOf(o, { canReach: () => true })`). Corrigé après la 1re planche : promeneur du puits qui flottait à mi-hauteur
  (pieds descendus au bas des pierres), oiseau qui tournait sur la tête de Léon, canards qui se chevauchaient, notes
  qui sortaient du toit.

**Étape 3 CODÉE (16/11, « go » de Flo dans la même conversation ; pas jouée sur téléphone)** : la balançoire.
- Dessin découpé dans `farmArt` : `swingFrameSprite` (poteaux, poutre, guirlande, prairie) et `swingSeatSprite(vue,
  dx, dy)` (cordes et siège, sur une toile de la taille de la balançoire) ; `swing()` les assemble au repos, pixel pour
  pixel comme avant. Quand quelqu'un est assis dessus (`FarmStrollers.isSwinging`), la scène dessine le cadre seul et
  le siège est une marque `deco` qui bouge ; le promeneur suit le siège (`seatOffset`, décalage appliqué dans
  `doingPlaced`, retourné avec la balançoire). « Réduire les animations » : balançoire normale, assis immobile.
- **De face** (rotation 0/2) : le siège monte et descend de 2 px, jambes qui battent ; une seule personne.
- **De profil** (1/3) : balancement de ±0,6 rad sur une corde de 24 px (2 s), jambes tendues en allant, repliées au
  retour, une main sur la corde. **Pousser** : 2e place derrière la balançoire (`Spot.withChild`), prise seulement
  par un adulte quand un enfant (Jules, `isChild`) a le siège ou y va ; ils prennent alors l'horloge commune (±0,45 rad,
  2,2 s) et l'adulte tend les bras quand le siège revient vers lui. Si l'enfant s'en va, l'adulte repart aussi.
  `planStops` reçoit qui arrive (un enfant ne pousse jamais).
- farm-check **79** : balançoire de face dans la ferme d'essai (`swingFront` vu) ; 6 h × 6 graines sur une balançoire
  de profil : on s'y balance, et le pousseur est toujours un adulte, toujours avec Jules sur le siège (15 156 images
  à pousser, 0 fautive).
- Vu : planche (face, profil, profil retourné, poussé des deux côtés, 3 moments) et dans la vraie scène (ferme niv. 12
  avec les décos des étapes 2 et 3 : un promeneur se balance de profil, un seul siège visible, aucune erreur).
  Scénarios : scratchpad (perdus) ; pour la vraie scène, créer la ferme par `import('/src/games/farm/farmMap.ts')`
  (`newFarm`, `buyAndPlace`) + `saveFarm` depuis `#/`, puis fermer en boucle l'aide et les « Niveau N » (boutons
  « C'est parti » / « Super »).

### Les visages des villageois (16/11 nuit, retour d'Eloise : « moche », il manquait un NEZ ; style C choisi sur planche)

Planche : https://claude.ai/artifact/VTTk5B8356B7HWPr2B7fQ4 (0 aujourd'hui, 1 + nez, A grands yeux brillants,
B joues roses, **C yeux allongés**). Appliqué (non commité) dans les têtes de `farmPeopleArt` (LOOKS, PLAIN_FRONT ;
la marche, les poses des promeneurs et Gaston à vélo suivent) et dans les portraits `faceSprite` de `farmArt` (bulles
de quête, commandes). Lettres de la palette commune (`SHARED`) : `e` haut de l'œil, `E` bas de l'œil (#2e2228),
`p` joue (#f7a3b0) à côté de l'œil, `n` nez (#e0a07c, 2 px de face ; de profil 1 px de peau qui dépasse du bord du
visage), `o` bouche (#b8545e) ; les anciennes joues `c` au bas du visage sont parties. Léon et Basile gardent
moustache et barbe à la place de la bouche ; les joues de Capucine sont sous ses lunettes sur le portrait.

## 23. Retours d'Eloise du 16/11 au soir : arbres, portraits, décos

### Les arbres prennent une case (FAIT le 16/11, non commité, pas joué sur téléphone)

Retour : « les arbres prennent trop de place, on ne peut pas mettre de chemin derrière ». MESURE : un arbre fruitier
occupait 2 × 2 cases pour un tronc de 4 px ; le feuillage (30 px de large, 42 de haut) dépassait déjà au-dessus.
Choix de Flo : **un arbre = la case de son tronc** (`tree()` dans data/placeables.ts, `size [1, 1]`). Le feuillage passe
par-dessus les cases voisines ; deux arbres côte à côte ont leurs feuillages qui se chevauchent (effet verger).
- Vieilles sauvegardes : `FARM_VERSION` 3, `standTreesOnTrunks` (farmSave) pose chaque arbre sur la case en bas à
  gauche de son ancien carré (`y + 1`). farm-check 80.
- Toucher (farmScene `objectAtWorld`) : un objet DEBOUT sous le doigt d'abord, puis le dessin des machines, enclos et
  arbres, et un chemin (plat) seulement en dernier : toucher un feuillage ou un toit dessiné par-dessus un chemin
  prend l'arbre ou la machine, plus le chemin.
- Vu en capture : chemin pavé derrière trois arbres et un banc, chemin de terre devant, toucher le feuillage au-dessus
  du pavé ouvre la bulle du Cerisier.

### Les portraits (style A choisi par Flo le 16/11, intégré, non commité, pas joué sur téléphone)

Retour : « les icônes des personnages sont encore moches dans les quêtes / commandes ». MESURE : `faceSprite` fait
14 × 14 pixels, peau d'une seule teinte, pas d'épaules, affiché à 28 px dans un cadre de 34 ; le reste de l'interface
a un contour et 3 tons. Planche : https://claude.ai/artifact/Az5H4KHvDF3cbFu4X5FESq (aujourd'hui / **A buste** 22 × 22,
épaules dans la tenue de la carte, tablier, carreaux de Basile, boutons dorés de Gaston, cadre 48 px / **B grosse
tête** 24 × 24, grands yeux 2 × 3 avec reflet, juste le col, cadre 52 px). Les deux gardent le visage C de la carte.
Dessin par un petit rastériseur à calques (masque + 3 tons, lumière en haut à gauche) branché sur `sprite()` de
farmPaint : source scratchpad `farm3/portraits/board.ts` (perdue à terme : la planche publiée la contient, minifiée).
**A choisi** (« A :) »). Intégré : `farmArtFaces.ts` (le rastériseur à calques, style A seul ; `farmArt` le
réexporte, les appelants ne changent pas), `SKIN` déménage dans farmPaint (une seule source pour la carte et les
portraits). `.farm-face` passe de 34 à 48 px (portrait ×2), 72 px dans un dialogue parlé (×3, `.farm-speech .farm-face`) ;
pastille de l'appel de la cour décalée (left 38 px) ; barre TEST descendue à +130 px sous la pastille de quête. Vu en
capture : pastille de quête, Quêtes, Commandes (Capucine et ses lunettes lisibles), dialogue de Marthe. PAS VU :
l'appel de la cour (farmGateCall).

### Le gros lot de décos + dépenser les Éloisettes (VALIDÉ par Flo le 16/11, à faire dans une conversation dédiée)

Retour : Eloise « veut bien plus de déco, elle aime beaucoup ce qu'on a fait ». Aujourd'hui : 17 décos en boutique
+ 6 trésors de colis. Les Éloisettes s'entassent (section 19, « Décisions de Flo » : à remesurer). Choix de Flo : faire
les deux d'un coup.
1. Liste chiffrée par thèmes, environ 25 à 30 décos : fleurs (massifs variés, lavande, tournesols, rosier grimpant),
   chemins (dalles, gravier, planches), mobilier de jardin (table de pique-nique, chaise longue, hamac, parasol),
   eau (passerelle, bassin aux nénuphars), lumières (guirlande, lampadaire), et de GRANDES pièces très chères qui
   absorbent les Éloisettes (kiosque, pergola, serre, cabane…). Prix et niveaux mesurés au simulateur.
2. Planche à choisir à l'œil (Flo et Eloise).
3. Code : data/placeables.ts, dessins, promeneurs qui s'en servent si c'est simple (section 22).

**MESURE du 16/11 (avant le lot, `FARM_DETAIL=1 node tools/farm-sim.mjs 200 1`)** : Éloisettes en poche de la
régulière : niv. 10 21 600 (j15), niv. 15 119 500, niv. 20 440 000, niv. 30 1 270 000 ; gain par jour ~2 000 au
niv. 10, ~6 000 au 15, ~9 000 au 20, ~15 000 au 30. Les décos de 2 à 400 valaient une à trois heures de gain.

**Validé par Flo (16/11) et CODÉ le 16/11 (non commité, pas joué sur téléphone).**
- **Plafond de charme** : une déco rapporte un dixième de son prix, **60 au plus** (`MAX_DECOR_CHARM` = un trésor
  légendaire, data/charm.ts). Sans lui, la pergola (10 000) donnait 1 000 de charme, toute l'échelle d'un coup.
  Aucune déco d'avant ne change (la plus chère, la mare, 15).
- **24 décos** (data/placeables.ts, niveau · prix ; annoncées « 22 » à Flo, erreur de compte : la liste est la même) : tulipes 5 · 20, chemin dallé 6 · 6, arrosoir 6 · 30 (se pose),
  tonneau fleuri 6 · 60, lavande 7 · 25, photophore 7 · 40 (se pose), table de pique-nique 8 · 300, tournesols 9 · 30,
  allée de gravier 9 · 5, bain d'oiseaux 9 · 250, lampadaire 10 · 350, chaise longue 11 · 500, girouette 11 · 400,
  hortensias 12 · 40, chemin de planches 13 · 10, parasol 13 · 400, bassin aux nénuphars 14 · 2 000, rosier grimpant
  15 · 120, guirlande lumineuse 15 · 800, hamac 16 · 1 500, charrette fleurie 17 · 1 200, jardinière 18 · 200, pont de
  jardin 19 · 5 000, balancelle 21 · 3 000. Les trois chemins se raccordent chacun avec son espèce (familles
  `pathFlag`, `pathGravel`, `pathPlank`).
- **7 grandes pièces** (`showpiece`, une par ferme, `maxCount` 1, rangée ou non : `buyRefusal` compte le rangement) :
  pergola fleurie 10 · 10 000, kiosque à musique 14 · 40 000, serre 17 · 80 000, cabane dans l'arbre 20 · 150 000,
  **pigeonnier** 23 · 250 000 (au lieu du moulin à vent proposé : il ressemblait au Moulin, une machine),
  manège de chevaux de bois 26 · 400 000, labyrinthe de haies 30 · 1 000 000.
- **Boutique Déco** (`decorShopList`, farmMap) : triée par niveau ; ce qui est ouvert, plus les décos du **prochain
  niveau seulement** sous cadenas, puis les trésors trouvés ; les grandes pièces ouvertes et **la prochaine seule**,
  sous la ligne « Grandes pièces : une seule de chaque par ferme. De beaux projets pour tes Éloisettes. » Au niv. 8 :
  7 décos neuves achetables, 4 du niv. 9 sous cadenas, la pergola en vue.
- **Dessins** : `farmArtDecor.ts` (face et profil pour les pièces longues, un seul dessin + miroir pour les rondes,
  `GARDEN_SYMMETRIC`) ; chemin commun `pathTile` (farmPaint), rose et scintillement déménagés dans farmPaint.
  **Lumières de nuit** généralisées : `glowsOf` (farmArt) remplace le cas de la lanterne dans farmScene ; brillent
  le lampadaire, le photophore, les ampoules de la guirlande, du kiosque et du manège, la fenêtre de la cabane.
- **Promeneurs** (gestes existants seulement) : tulipes, lavande, hortensias comme les parterres ; tournesols à côté
  seulement (ils cachent qui est derrière) ; table de pique-nique de face comme la table à thé (à deux : trinquer) ;
  bain d'oiseaux comme le nichoir ; bassin : pêcher ou jeter une pièce. Le reste : l'arrêt simple. Les grandes pièces
  attirent (poids = charme, 60).
- **MESURE après le lot** (simulateur : chaque profil achète la grande pièce suivante dès qu'il a son prix + deux
  réserves, `buyShowpieces`) : la régulière les prend le jour où elles s'ouvrent (pergola j15, kiosque j28, serre j46,
  cabane j66, pigeonnier j85, manège j102) ; Éloisettes en poche au niv. 20 : 322 000 (au lieu de 440 000), au niv. 30
  : **403 000 (au lieu de 1 270 000)** ; le labyrinthe (1 000 000) reste un objectif au-delà du niv. 30. Les six
  grandes pièces mènent seules à « Ferme de rêve » (300 de charme) : accepté, elles coûtent ce qu'elles coûtent.
- Vérifié : farm-check **86** (plafond, boutique au niv. 8, une grande pièce par ferme rangée ou non, chemins dallé /
  gravier, arrosoir sur un banc) ; planche et vraie scène (ferme niv. 30 garnie, de jour et de nuit, boutique niv. 8).
  Scénarios de capture : scratchpad (perdus) ; méthode de la section 22 + fuseau `Emulation.setTimezoneOverride`
  (`Etc/GMT±N`) pour forcer la nuit, bouton « Vue d'ensemble » pour voir loin.
- **Pas fait** : le manège ne tourne pas, la balancelle et le hamac ne bougent pas, personne ne s'assoit dans les
  grandes pièces (gestes neufs à dessiner si Eloise le demande).

## 24. Retours de Flo et Eloise du 17/11 : un repas par enclos, la farine (non commité, pas joué sur téléphone)

**Un minuteur par enclos** (demande : « pas qu'une bête ait son propre minuteur ») : avant, chaque bête avait le sien ;
une bête achetée plus tard, ou nourrie quand les cookies manquaient, restait décalée pour toujours (« poule A dans
10 min, poule B dans 12 »). Maintenant l'enclos fait UN REPAS :
- Nourrir lance le repas de toutes les bêtes que la grange peut nourrir, avec un seul minuteur (`readyAt` de l'enclos,
  `fed` = combien mangent : les premières de `animals`) ;
- pendant le repas, on ne nourrit plus : une bête arrivée entre-temps (achat, colis) ou laissée sans cookie mange au
  repas suivant (la bulle le dit : « 2 mangeront au prochain repas », « Il manque 2 cookies : les autres mangeront au
  prochain repas ») ;
- Ramasser prend tout le repas et l'enclos entier a faim de nouveau.
- Chaque enclos reste à toucher séparément (choix de Flo : pas de « nourrir tous les poulaillers » d'un coup).
- Toucher un enclos affamé ne nourrit d'un coup que si la grange nourrit TOUT l'enclos ; sinon la bulle s'ouvre
  (« 4 en grange » en rouge + qui attendra) : sans ça, un toucher laissait 2 poules un cycle entier sans prévenir.
- Sauvegarde : FARM_VERSION 4, `animals` = la race de chaque bête (null = ordinaire), `breeds` supprimé ; une vieille
  sauvegarde garde ses bêtes, celles qui mangeaient passent en tête et le repas finit avec la dernière (personne ne
  gagne de temps). Le sablier raccourcit le repas. farm-check : 6 vérifications neuves.
- Le simulateur n'a pas changé : il regroupe les bêtes par espèce et n'agit qu'aux visites, où elles mangent déjà ensemble.

**La farine** (ressenti « trop de commandes de farine, un seul moulin » au niveau 8) : MESURE du 17/11 sur 20 000
commandes au niveau 8, 38 % des commandes demandent de la farine (directe, pain, tarte), 6,7 sacs chacune, soit
67 min de moulin ; le 2e moulin n'ouvre qu'au niveau 10. Cause : la quantité d'une commande suit la VALEUR (farine 4,
le produit de machine le moins cher) et ne compte pas les 10 min de moulin par sac.
Correctif (go de Flo) : **le Moulin fait 2 farines par fournée** (6 blés -> 2 farines, 10 min). Valeur, Éloisettes,
XP des commandes et blé par sac inchangés ; temps de moulin moyen par commande 25 -> ~12 min.
MESURE `farm-sim` (graines 7 et 3, 90 jours) : de 0 à 10 % plus rapide entre les niveaux 5 et 15, surtout chez l'accro
(niv 15 : j15,5 -> j14,0 graine 7 ; j14,6 -> j13,7 graine 3), dans le bruit au-delà (niv 30 accro j57,5 -> j55,5 /
j55,9 -> j55,0 ; régulière niv 20 : -1,6 j / +0,8 j). Le Fournil (30 min le pain) reste lent, voulu.
La quête de Léon « Fabriquer 2 farines » se fait en une fournée.

**Races rares = apparences à mettre depuis l'enclos** (idée de Flo, 17/11 ; avant, une race trouvée enclos pleins
attendait qu'on construise un nouvel enclos) : une race trouvée dans un colis entre toujours comme une bête de plus
s'il y a de la place ; sinon elle attend (`waitingBreeds` = les races trouvées que personne ne porte). Dans la bulle d'un
enclos qui a une race de son espèce (portée ici ou en attente), une rangée montre ses bêtes : toucher une bête la fait
passer à l'apparence suivante (ordinaire, puis chaque race de son espèce encore libre ; `restyleAnimal`, farmParcels).
Une race trouvée habille UNE bête : l'enlever la remet en attente, le bonus de production suit la race portée.
Le conseil « que faire de cette race » est écrit à un seul endroit (`waitingBreedHint`) : boutique et colis.
Plus tard, la même idée pour les bâtiments (skins de machines).

**Décos hautes sur 2 cases** (demande d'Eloise : « en placer plus ») : puits, balançoire et fontaine dorée passent de
2 x 2 à 2 x 1, leur dessin monte sur la rangée de derrière comme le feuillage des arbres ; `turnsInPlace` = leur emprise
ne tourne pas avec elles (un puits vu de côté prend la même largeur). FARM_VERSION 5 : les déjà posées descendent
d'une rangée et restent dessinées au même endroit. Places des promeneurs écrites depuis la base (`h`), vérifiées en
capture (puits de face et de profil, fontaine). GARDÉS en 2 x 2 : le pigeonnier (presque 4 cases de haut, il cacherait
3 rangées ; pièce unique, le réduire ne fait rien placer de plus) et les mares (eau plate : sur 2 x 1, un banc
derrière semblerait dans l'eau ; à redessiner plus petites si Eloise le demande). farm-check 103.

## 25. Le polish des animaux (demande d'Eloise du 17/11 ; style C choisi par Flo, CODÉ le 17/11, non commité, pas joué sur téléphone)

MESURE du 17/11 : les bêtes étaient minuscules (poule 8 × 7, vache 14 × 10, abeille 6 × 4 ; au zoom normal d'un
téléphone, 1 pixel de dessin = 2 px d'écran), deux tons au plus, la poule de face n'avait pas de crête visible.
Planche : https://claude.ai/artifact/5Fmv82J2US7My4bUoygoNQ (A même taille, B plus grands naturels, **C plus grands
mignons**). Choix de Flo : **« plus grand mignon », et le même style pour TOUS les animaux.**

- **Le style C** : en boule, grands yeux 2 × 2 avec un reflet blanc, joues roses (comme les villageois) ; au geste
  (frame 1 : picorer, brouter, fouiller, barboter, grignoter) la tête descend et les yeux se ferment.
- **Tailles** (dessin, sans le contour) : poule 12 × 11, vache 19 × 14, mouton 17 × 11, cochon 16 × 11, chèvre 16 × 14,
  canard 12 × 10, lapin 12 × 12, abeille 10 × 8. Les races gardent la taille de leur espèce.
- **Code** : tous les animaux vivent dans `farmArtAnimals.ts` (section ANIMALS, la poule et la vache y ont déménagé
  de farmArt) : des cartes de pixels (corps + tête posée dessus), les mêmes lettres partout (L clair, w base, s ombre,
  k œil, e reflet, p joue) ; une race = la même carte avec une autre palette (le canard mandarin a ses propres cartes).
  `animalArt` / `breedArt` remplacent `lot2Animal` / `lot2Breed` ; farmArt garde `animalSprite` / `breedSprite` (cache).
- **Recalé** : `LOT2_PEN_AREAS` (canards centrés au même endroit de la mare, pieds au même niveau ; abeilles dans le même
  ciel), les boutons de race de la
  bulle d'enclos (40 -> 48 px, le dessin le plus grand qui tient), la planche des dessins (les 8 animaux et 9 races).
- **Vu en capture** : les 8 enclos pleins avec une race chacun (de nuit), la boutique Animaux et les races en attente,
  les bulles de l'étable et du poulailler (6 poules = 2 rangées de boutons), les promeneurs qui nourrissent les canards.
  farm-check : tout est bon ; build OK. PAS VU : le colis qui donne une race (dessin × 6 : la vache fait 126 px de
  large, dans un cadre de 180).
- **Les canetons de la mare-déco (18/11, « go » de Flo)** : le canard de la ferme (12 × 10) était aussi gros que le
  villageois et couvrait presque toute l'eau de la mare 2 × 2. Les promeneurs nourrissent maintenant deux **canetons**
  jaunes, 9 × 8, même style (yeux brillants, joue rose, tête baissée pour barboter), dessinés à côté de leurs oiseaux
  dans `farmStrollerActs.ts` (`DUCKLING_ROWS`, `DUCKLING_WATERLINE` : coupés au-dessus des pattes) ; `DUCK_WATERLINE`
  est supprimé. Vu en capture (les deux sens de la mare, en route et en train de barboter) : l'eau se voit autour.
- Sauvegarde des fichiers d'avant : `C:/Users/Flo/CouchRPG/.claude/backups/2026-11-17/eloise-animaux/` et
  `.../2026-11-18/eloise-canetons/`.

## 26. Styles de bâtiments et nouvelles décos (demande de Flo du 18/11, rien de codé)

Demande : plus de décos, et surtout des **styles (skins) de bâtiments** pour dépenser, plus des styles **rares dans
les colis** (bâtiments et décos), en plus de ceux qu'on achète.

**Tranché par Flo le 18/11** : les styles achetables se paient en **Éloisettes** (pas en pièces du site) ; un style
acheté vaut **pour un bâtiment** (« Moulin en Chalet »), pas pour toute la ferme.

**Méthode proposée (MESURE du 18/11)** : les 21 bâtiments (13 machines, 8 enclos) utilisent 314 couleurs, mais leurs
toits passent par 12 gammes nommées (`Tones` : ROOF_RED, ROOF_SLATE…, farmPaint et farmArtMachines), le bois par
`C.wood*` (18 bâtiments) et la pierre par `WARM_STONE` (14). Un **habillage** remplace ces gammes sur le dessin déjà
fait (aucun redessin), et un habillage rare ajoute un détail calculé (neige au faîte, glaçage qui coule, pétales,
paillettes). Planche : `docs/ferme-skins-board.js` (s'exécute dans la page via `page.eval`, rend un PNG).
- Proposés à l'achat : Chaumière, Chalet, Provence, Bord de mer, Forêt. Rares (colis, album) : Cerisier (rare), Pain
  d'épices et Hiver (épiques), Doré (légendaire) ; un habillage rare trouvé habille gratuitement tous les bâtiments.
- **Limite vue sur la planche** : ça marche sur les maisons à toit en tuiles (Fournil, Cookiterie, Laiterie, Poulailler) ;
  le Moulin (dôme), l'Étable (toit rouge à elle), la Bergerie (chaume à elle) ont des couleurs de toit en dur : il
  faut d'abord les faire passer par une gamme `Tones` (retouche du code des dessins, pas un redessin). Pain d'épices
  demande aussi des murs bruns (gamme des murs à nommer).
- **Fait le 18/11 (non commité)** : toutes les gammes de toit vivent dans `farmPaint.ts` et sont listées dans
  `ROOF_TONES` (un toit neuf doit y entrer). Le chaume de la Bergerie (`THATCH_SHEEPFOLD`), le chapeau du Moulin
  (`MILL_CAP`) et les planches rouges de l'Étable (`BARN_RED`, la couleur de la grange compte comme son toit) sont
  devenus des gammes nommées. MESURE : les 42 dessins (21 bâtiments × 2 vues) sont **identiques au pixel** avant/après
  (scénario de comparaison : scratchpad, perdu à terme). Planche complète : les 21 suivent les 9 thèmes. Flo trouve les
  thèmes « sympas ». Restent : Pain d'épices (murs crème : il faudrait une gamme des murs), puis le code du système.

### Les styles de bâtiments CODÉS (18/11, go de Flo, non commité, pas joué sur téléphone)

- **Pain d'épices devient « Sucre glace »** (Flo : « fais-toi confiance ») : toit glacé qui coule, bonbons, bois et
  pierre couleur biscuit ; un vrai pain d'épices demandait une gamme des murs sur les 21 bâtiments.
- **Données** : `data/styles.ts` (`STYLES` : nom, tons de toit / bois / pierre, `touch` = neige, glaçage, pétales,
  paillettes). Un style **de boutique** a un `unlock` : Chaumière niv. 5, Provence 7, Bord de mer 9, Forêt 11,
  Chalet 13. Un style **de colis** n'en a pas : sa rareté vit dans `PRIZES` (data/parcels.ts), un seul endroit :
  Cerisier rare, Sucre glace et Hiver épiques, Doré légendaire. Prix d'un style de boutique : **1 000 + 10 × le prix du
  bâtiment** (`stylePrice` : Cookiterie 1 400, Fournil 2 200, Étable 3 500, Crêperie 10 000 ; 105 achats possibles,
  ~546 000 🌰 en tout).
- **Sauvegarde** (pas de changement de version, champs neufs facultatifs) : `PlacedObject.style` (machines et enclos,
  `isBuilding`), `FarmSave.boughtStyles` (par type de bâtiment : chaque exemplaire peut le porter). Un style de colis
  est possédé dès qu'il est dans l'**album** (`TreasureId` inclut `StyleId`). La lecture jette un style sur autre chose
  qu'un bâtiment et un style de colis noté « acheté ».
- **Règles** : `farmStyles.ts` (`styleRefusal` : locked / missing / notBought, `buyStyle`, `wearStyle`). Un style de
  colis ne ressort jamais une fois trouvé (`isPrizeOpen`) : pas de lot vide.
- **Dessin** : `farmArtStyles.ts` (`styledSprite` : échange les couleurs de `ROOF_TONES`, `C.wood*`, `WARM_STONE` rang
  pour rang, puis peint la touche sur les pixels de toit trouvés) ; `objectSprite(id, view, wearing)` le met en cache
  par style ; `styleShowcase` = le Fournil dans le style (colis, album).
- **Écran** : Aménager > toucher un bâtiment > bouton **Style** (`farmStylePicker.ts`) : grand aperçu, 10 vignettes
  (d'origine + 9), toucher une vignette ne fait que montrer ; le bouton du bas porte, achète et porte, ou dit pourquoi
  pas (« En vente au niv. 9 », « À trouver dans les colis de Gaston », « Il te manque … »). Note dans la Boutique >
  Bâtiments et dans le colis qui apporte un style. Vu en capture (la carte avec 4 styles, la fenêtre, le chemin complet
  au doigt) : la fenêtre tient entière sur 390 × 844, « Fermer » visible.
- **MESURE (simulateur, graines 1 et 2, `NO_STYLES=1` pour comparer)** : chaque profil achète des styles avec ce qui
  reste une fois la prochaine grande pièce ouverte payée et la réserve gardée. La régulière : 11 styles au niv. 10,
  44 au niv. 15, 75 au niv. 20, 90 au niv. 30 (408 000 🌰) ; **les niveaux ne bougent pas** (± 2 jours, du bruit) ;
  le manège passe après le niv. 30 (les styles et les grandes pièces se partagent le surplus). Les styles de colis
  sortent tôt (~12 colis par jour dans le simulateur) : Hiver et Cerisier en 1 à 4 jours, Doré entre j2 et j30 selon
  la graine (au début, la Reine des abeilles est fermée : Doré fait un tiers des légendaires).
- farm-check : **115** (16 neuves : vente par niveau, prix, un achat par type, porter, colis une seule fois, sauvegarde
  cassée nettoyée).
- **Reste** (étape suivante, conversation dédiée) : un 3e lot de décos + des variantes rares de décos dans les colis.

## 27. Le 3e lot de décos et les variantes rares (18/11, CODÉ le 18/11, non commité, pas joué sur téléphone)

**MESURE du 18/11** (`FARM_DETAIL=1 node tools/farm-sim.mjs 200 1`, styles compris) : les niveaux 22 à 30 n'ouvrent
aucune déco normale ; la régulière a 28 000 🌰 en poche au niv. 20, 175 000 au 25, 389 000 au 30, et n'achète pas le
manège avant le 30. D'où un lot coupé en deux : une moitié là où Eloise joue, une moitié pour la fin.

**Liste validée** (niveau · prix ; prix à remesurer au simulateur en codant) :
- Tout de suite : Torche 6 · 25 (se pose sur barrière, muret, banc ; brille), Pas japonais 7 · 8 (plat), Muret de
  pierre 8 · 20 (famille qui se raccorde, porte une petite déco), Cloches à semis 10 · 80, Topiaire en boule 12 · 150,
  Marelle 14 · 60 (plat, 2×1), Bocal à lucioles 16 · 300 (se pose, brille), Cadran solaire 17 · 600, Salon en osier
  19 · 1 500 (2×1), Bac à sable 20 · 1 000 (2×1).
- Fin de partie : Topiaire lapin 22 · 1 500, Lanternes de papier 22 · 2 500 (2×1, brillent), Vasque sur colonne
  23 · 2 000, Statue de biche 23 · 3 500, Toboggan 24 · 4 000 (2×1), Topiaire cœur 25 · 2 500, Cabane à outils
  25 · 6 000 (2×2), Tipi 26 · 8 000 (2×2), Porte ronde 27 · 5 000 (2×1, se raccorde au muret), Cascade de rocaille
  28 · 15 000 (2×2), Roulotte 29 · 25 000 (3×2), **Carrosse fleuri** 30 · 40 000 (3×2 ; « Calèche fleurie » à la
  liste, devenue un carrosse sur la planche : la calèche ouverte ne se lisait pas en pixels).
- Pas de nouvelle grande pièce. Écarté : le ruisseau qui se raccorde (on marcherait sur l'eau).

**Variantes rares (12), modèle validé** : un recoloriage du dessin existant, plus une touche calculée (glaçage,
pétales, paillettes, veines, pois, arc-en-ciel, fleurs) ; trouvée dans un colis, elle va dans l'album et habille
gratuitement chaque exemplaire de sa déco (bouton Style) ; ne ressort jamais ; ne tombe que si sa déco est ouverte au
niveau du joueur ; pas pour les familles qui se raccordent. **Décision d'architecture validée par Flo** : étendre
`PlacedObject.style` aux décos et réutiliser `farmStylePicker`, pas de second système.
Rares : Roses bleues (parterre de roses), Pot en faïence, Tulipes perroquet, Nichoir en pain d'épices, Hortensias de
lune (blancs, scintillants ; « arc-en-ciel » à la liste, mais les hortensias d'aujourd'hui sont déjà multicolores),
Parasol arc-en-ciel. Épiques : Banc des amoureux, Lanterne de fée (lumière bleue la nuit), Bain d'oiseaux en marbre
rose, Balancelle fleurie. Légendaires : Puits aux souhaits (doré), Bassin aux lotus.

**Planche** : https://claude.ai/artifact/Cg6qWRemAfuDfyRoDZd872 (jour et nuit, à ×4, le muret en scène avec ce qui s'y
pose). Sources : `docs/ferme-lot3-board/` (`lot3Art.ts` = les dessins, à déplacer dans `farmArtDecor.ts` au codage ;
`board.ts` = la mise en page et le moteur des variantes ; `build.sh` regroupe avec l'esbuild du projet). Vues de face
seulement : les profils des pièces 2×1 et plus restent à dessiner. Points faibles connus : la biche (silhouette
proche d'un lama), les cloches à semis, la porte ronde un peu massive.
**Tri de Flo et Eloise (18/11)** : tout est **gardé**, sauf les **Cloches à semis, coupées** (le verre sur la terre se
lit mal) et le **Bassin aux lotus, à refaire** : le recoloriage seul ne disait rien. Trois versions sur la planche, avec
de grands lotus dessinés par-dessus (`lotus` / `goldFrog` dans `board.ts`) : A lotus roses, B lotus d'or sur eau bleu
nuit, C grenouille d'or couronnée. **Choix de Flo : A, lotus roses** (marbre blanc semé d'or, eau turquoise qui
scintille, deux grands lotus roses et un blanc, carpes dorées, les petites fleurs du bassin deviennent des feuilles).

### Le lot 3 CODÉ (18/11, non commité, pas joué sur téléphone)

- **Les 21 décos** (`data/placeables.ts`, prix et niveaux de la liste) ; dessins dans **`farmArtLot3.ts`** et pas dans
  `farmArtDecor.ts` (déjà 1 486 lignes ; même découpage que `farmArtMachines` / `farmArtAnimals`). `lot3Decor(id, view)`,
  `lot3Glows`, `LOT3_SYMMETRIC` (les pièces carrées ou rondes : un seul dessin, retourné). **Profils dessinés** pour
  les pièces longues : marelle (le dessin à plat tourné d'un quart), salon en osier, bac à sable, lanternes de papier,
  toboggan, roulotte, carrosse. La cabane à outils, le tipi et la rocaille (2×2) gardent leur face.
- **Muret** : famille qui se raccorde `wall` (`joins`, porte une petite déco, siège `WALL_SEAT`). **Porte ronde** :
  2×1 de la même famille, jamais tournée ; `joinIndex` l'inscrit sur ses deux cases, les murets voisins s'y raccordent ;
  on passe dessous comme sous le portillon (`farmPaths`). Les promeneurs ne s'arrêtent pas devant (comme la haie).
- **Torche et bocal à lucioles** se posent (`perches`) sur barrière, muret, banc, puits, tas de bûches ; la torche
  posée n'a plus que sa coupe. **Les lumières ont leur couleur** (`Glow.tint`) : torche orange, bocal vert, lanternes
  roses ; sans couleur, la lumière chaude d'avant.
- **Styles de décos** (le nom de code des « variantes rares ») : `DecorStyleId`, `data/styles.ts DECOR_STYLES` (nom,
  déco), rareté dans `PRIZES` (prix `decorStyle`), recettes de dessin dans `farmArtStyles.ts` (`DECOR_RECIPES` :
  couleurs échangées, touche, dessin ajouté sur la face seulement, lumières). `PlacedObject.style` est un
  `ObjectStyleId` (style de bâtiment ou de déco) ; la lecture de la sauvegarde jette un style qui ne va pas sur
  l'objet (`fitsStyle`). Règles : `farmStyles.ts` (`stylesFor`, `hasStyles`, `styleRefusal`, `wearStyle`) ; écran :
  le même `farmStylePicker` (bouton Style sur une déco qui a des styles). Un style de déco ne sort d'un colis que si sa
  déco est en vente au niveau du joueur (`isPrizeOpen`), une seule fois ; il ne donne pas de Charme.
- **Profil d'une déco habillée** : couleurs et touche seulement ; le dessin ajouté (cœur du banc, pièces du puits) et
  les lumières propres au style ne vont que sur la face.
- **MESURE (simulateur, graines 1 et 2, avant / après)** : les niveaux ne bougent pas (au plus 2,5 jours au niv. 30,
  dans les deux sens). Les colis rares et épiques ont plus de lots tant que les styles de déco ne sont pas trouvés :
  un peu moins de boosters (accro : 784/91/381 contre 844/103/424, graine 1). Les styles de déco sortent peu après
  leur déco (régulière : rares j2 à j24, Balancelle fleurie ~j76, légendaires j8 à j103 selon profil et graine).
  **Prix gardés** : la régulière a ~180 000 🌰 au niv. 25 et ~400 000 au 30 ; une pièce de chaque déco de fin coûte
  115 000 ; le Carrosse (40 000) vaut quelques jours d'épargne, sous les grandes pièces.
- farm-check : **134** (19 neuves : muret et porte ronde, ce qui s'y pose, styles de déco portés / refusés /
  sauvegardés / jetés, colis qui n'en donne qu'à leur niveau, une fois chacun).
- Vu en capture (390 × 844, ferme de démonstration niv. 30) : jour, nuit, carte Style du bassin, album. La planche
  `docs/ferme-lot3-board/` est **figée** (elle a servi au choix) : les dessins vivent dans le jeu.
- **Reste** : l'entrée des Nouveautés (à valider par Flo avant publication) ; le test sur téléphone.

## 28. Retours d'Eloise du 05/12 (CODÉ le 05/12, non commité, pas joué sur téléphone)

Trois demandes d'Eloise, passées par Flo : « trié par sorte pour les stockés / que ça mette l'élément que je suis
censé avoir à zéro même si j'en ai plus », « trouver une utilité aux œufs et aux truffes », « plus de niveaux de
décoration mais du coup plus d'espace qu'actuellement ».

### 1. La grange triée par sorte, avec les zéros

- **Ordre** (`farmBarn.ts`, `barnGroups`) : Cultures (ordre d'ouverture), Fruits, Produits des animaux, puis un groupe
  par machine, les machines dans l'ordre où elles s'ouvrent (Cookiterie, Moulin, Fournil, Omeletterie, Laiterie…),
  chaque recette par niveau. Un petit titre par groupe (`farm-subtitle`). Un objet qu'aucun groupe ne liste (jamais
  attendu) irait dans « Autres » plutôt que disparaître.
- **Ce qui reste à 0** : tout ce qui est ouvert au niveau de la joueuse (culture, animal, arbre, recette), plus tout
  ce qu'elle a en grange même avant son niveau. Calculé depuis les données : **aucun champ de sauvegarde**, pas de
  migration. Vignette à 0 grisée (`.farm-item.is-empty`, icône en gris) ; la toucher dit d'où ça vient (« Omelette :
  plus rien en grange. Se fait à l'Omeletterie. », `whereFrom`). Au niv. 30 : 76 vignettes en 17 groupes.

### 2. Une utilité aux œufs et aux truffes

**MESURE avant** (simulateur, graine 1, nouveau compteur `FARM_DETAIL` « egg : / truffle : » = produits, utilisés en
recette, demandés par les commandes et la charrette, vendus faute d'usage ; ce que le modèle vend, une vraie joueuse
le garde en grange) : la régulière, œufs niv. 10-19 : 3 555 produits, 13 % en recettes, 14 % en commandes, **72 %
sans usage** (71 % au niv. 20-30) ; truffes niv. 10-19 : 1 330, 0 en recette, 6 % en commandes, **92 % sans usage**
(97 % au niv. 20-30). Le seul débouché des truffes était la galette (niv. 28).

**Ajouts** (ids neufs en fin de liste partout) :
- **Omeletterie** (niv. 6, 150 🌰, machine 2 × 2, `omelettery`) : chaumière crème, toit vert sauge (gamme
  `ROOF_SAGE`, donc les styles de bâtiments marchent), un œuf au plat sur le pignon, une poêle pour enseigne, un panier
  d'œufs ; cheminée qui fume (`OMELETTERY_CHIMNEY`). Dessins face et profil dans `farmArtMachines.ts`.
- **Recettes** : Omelette (Omeletterie, niv. 6, 3 œufs, 15 min, valeur 24) ; Meringue (Sucrerie, niv. 9, 3 œufs + 1
  sucre, 30 min, 45) ; Omelette aux truffes (Omeletterie, niv. 10, 2 œufs + 1 truffe, 30 min, 75) ; Fromage truffé
  (Laiterie, niv. 13, 2 laits + 2 truffes, 2 h, 155). Icônes dans `farmArtItems.ts`.
- **Commandes** : les villageois demandent plus souvent les œufs (poids 3) et les truffes (poids 4) que le reste
  (`ORDER_WEIGHTS`, `drawItem`, farmOrders ; commandes du tableau et charrette ; le simulateur fait le même tirage).
- **Quêtes** (à la fin de la liste, elles s'ouvrent à côté de l'histoire) : Gaston « L'omelette de Gaston » (niv. 6,
  construire l'Omeletterie, 3 omelettes) et « L'omelette aux truffes » (niv. 10) ; Mme Pivoine « Les meringues »
  (niv. 9) ; Léon « Le fromage truffé » (niv. 13).

**MESURE après** (même graine) : œufs niv. 1-9 plus rien sans usage (32 % avant) ; niv. 10-19 **26 %** sans usage
(36 % en recettes, 37 % en commandes) ; niv. 20-30 33 %. Truffes niv. 10-19 **55 %** sans usage (14 % en recettes,
29 % en commandes), niv. 20-30 **80 %**. **Reste à trancher par Flo** : avec trois porcheries (15 cochons, une truffe de
45 chacun toutes les 3 h), les truffes pèsent près de la moitié de tout ce que les commandes peuvent prendre ; aucun
débouché ne les absorbe sans changer le cochon (moins de truffes, cycle plus long) — pas touché.

### 3. Plus de place, plus de paliers de charme

Lecture retenue : « niveaux de décoration » = les **paliers de Charme** (la Boutique Déco disait « Le plus haut
palier ! » à 300) ; « plus d'espace » = agrandir la ferme. Les décos, elles, s'ouvraient déjà à chaque niveau de 1 à 30.

- **La ferme s'agrandit au sud** : la carte passe de 24 × 24 à **24 × 36** (`MAP_W`, `MAP_H`, `PARCELS_W`,
  `PARCEL_COUNT`, data/land.ts) ; deux rangées de 4 parcelles sous celles du lot 1. Les numéros des 16 premières
  parcelles ne changent pas (indice = py × 4 + px) : **les sauvegardes se lisent telles quelles**, pas de migration.
  Au sud, ce n'est pas de la prairie d'office : la forêt reste tant qu'aucune parcelle ne touche la ferme
  (`isOpenLand`, `openBottom`) ; une petite ferme est dessinée exactement comme avant (sol, arbres, broussailles :
  les rangées neuves ont leurs propres graines de hasard), la route sort toujours de la forêt six cases sous la
  prairie (`roadEndRow`, villageois, Gaston et promeneurs), la caméra et le dézoom s'arrêtent au bord de la prairie.
- **8 parcelles de plus**, une tous les deux niveaux (`PARCEL_STEPS`) : niv. 16 · 15 000, 18 · 25 000, 20 · 40 000,
  22 · 60 000, 24 · 80 000, 26 · 100 000, 28 · 125 000, 30 · 150 000 (595 000 🌰 en tout). L'annonce de niveau dit
  « Terrain : un de plus à vendre, 15 000 Éloisettes, sur son panneau » (pour les parcelles du lot 1 aussi).
- **4 paliers de Charme** après 300 (data/charm.ts) : 450 Ferme enchantée (+17 %, Gaston toutes les 2 h 35),
  650 Ferme féerique (+19 %, 2 h 25, 5 promeneurs), 900 Ferme magique (+21 %, 2 h 15), 1 200 Ferme des merveilles
  (+23 %, 2 h 05). Les profils du simulateur qui décorent atteignent 650 (j31 à j102) ; 900 et 1 200 restent des buts
  pour une joueuse qui décore beaucoup.

### Le rythme et les Éloisettes (simulateur, moyenne des graines 1 à 4, `BEFORE_28=1` rejoue l'avant)

Sans compensation, les recettes neuves accéléraient les niveaux 16 à 30 de 4 à 5 % (régulière niv. 30 : j117 au lieu
de j122,4 ; posée j192 au lieu de j203). **Table d'XP des niveaux 16 à 30 : 17 000 + 575 par niveau** (avant
16 300 + 550, + 4,3 % ; une joueuse au-dessus du niv. 15 voit sa barre reculer d'environ 4 %). **Remplacée le même jour
après la laine** : niv. 11 à 14 + 5 %, niv. 16 à 30 = 17 800 + 600 par niveau (voir « La laine » plus bas).

| profil | niv. 15 avant → après | niv. 20 | niv. 30 |
|---|---|---|---|
| Posée | j50,8 → j49,2 | j108,3 → j104,9 | j202,7 → j198,9 |
| Régulière | j30,9 → j30,5 | j66,0 → j63,0 | j122,4 → j119,8 |
| Accro | j13,8 → j13,9 | j29,7 → j29,2 | j55,1 → j54,6 |

Restent 1 à 3 % plus rapides, dans le bruit (± 2,5 jours). Le niv. 10 arrive un jour plus tard (l'Omeletterie coûte au
niv. 6). **Éloisettes** (régulière, graine 1) : 391 500 en poche au niv. 30 avant, **119 500 après** ; elle achète les
parcelles du sud de j46 (15 000) à j114 (125 000), 77 styles au lieu de 91, et le manège passe après le niv. 30.

### Vérifications et captures

- farm-check : **149** après la laine (2 de plus : la Feutrerie, le poids de la laine) ; **147** avant (13 neuves : l'Omeletterie fait ses omelettes, premiers usages des œufs et des truffes, poids
  des commandes, forêt au sud d'une petite ferme, lot 1 fini au niv. 15 puis parcelle à 15 000 au niv. 16, les 24
  parcelles achetables, porte au bord sud, chemin jusqu'aux coins du sud, sauvegarde d'une ferme agrandie, grange
  complète à 0 au niv. 30, grange du niv. 1 avec un objet tenu avant son niveau, « d'où ça vient », paliers de charme).
- Simulateur : `FARM_DETAIL` affiche le devenir des œufs et des truffes (`FLOW=egg,truffle` par défaut) et les dates
  d'achat des terrains du sud ; `BEFORE_28=1` rejoue sans rien de cette section ; `ORDER_WEIGHTS="egg:2,truffle:3"`
  essaie d'autres poids.
- Vu en capture (390 × 844) : ferme niv. 30 aux 24 parcelles en vue d'ensemble (bords, route, porte au sud), ferme
  niv. 16 (prairie du sud ouverte, quatre panneaux, forêt au-delà), ferme niv. 10 (inchangée), bulle de
  l'Omeletterie, grange (groupes, zéros grisés, message « d'où ça vient »), annonce du niv. 16, Boutique. Scénarios
  dans le scratchpad (perdus) : ferme bâtie par `import('/src/games/farm/farmMap.ts')` depuis `#/`.
- **Reste** : l'entrée des Nouveautés (à valider par Flo) ; le test sur téléphone ; la lecture « paliers de charme » à
  confirmer avec Eloise. (Table d'XP relevée et truffes réduites : validées par Flo le 05/12.)

### 4. La laine (demande de Flo du 05/12, validée)

**Constat** : la vraie sauvegarde d'Eloise (05/12) a **535 laines** en grange ; seule la Filature s'en servait (pelote =
2 laines, niv. 13). **MESURE avant** (graine 1) : la régulière laisse 82 % de sa laine sans usage au niv. 10-19, 72 %
au niv. 20-30 ; Accro++ (qui garde tout) en entasse 71 % puis 61 %.

- **Feutrerie** (niv. 8, comme le mouton, 300 🌰, `feltWorks`) : atelier à colombages sous un toit d'ardoise
  (`ROOF_SLATE`, les styles marchent), un mouton en feutre sur l'enseigne, des balles de toison devant la porte,
  cheminée de pierre qui fume (`FELT_WORKS_CHIMNEY`). Le feutre se presse avec la toison brute : pas besoin de
  la Filature.
- **Recettes** (que de la laine, marge de 20 % seulement pour ne pas trop accélérer) : Chaussons en feutre (niv. 8,
  3 laines, 45 min, valeur 108), Mouton en feutre (niv. 11, 4 laines, 1 h, 144), Tapis de laine (niv. 16, 6 laines,
  2 h, 216). Icônes dans `farmArtItems.ts`.
- **Commandes** : la laine est demandée 3 fois plus souvent qu'un produit ordinaire (`ORDER_WEIGHTS`).
- **Quêtes** : Jules « Des chaussons tout doux » (niv. 8, après les moutons), Rosalie « Un tapis pour la boutique »
  (niv. 16).
- **MESURE après** (graine 1) : la régulière laisse 26 % de sa laine sans usage au niv. 10-19 (82 % avant), 45 % au
  niv. 20-30 (72 %) ; Accro++ n'en entasse plus que 2 % au niv. 10-19 (71 %) et 12 % au niv. 20-30 (61 %).
- **Rythme** : la Feutrerie accélérait les niveaux à partir du 12 de 4 à 6 % (Accro++ niv. 30 j45,5 au lieu de j47,4).
  Table d'XP : **niv. 11 à 14 + 5 % (5 110, 6 540, 7 950, 9 380), niv. 16 à 30 = 17 800 + 600 par niveau**. Accro++
  retombe sur son rythme d'avant la laine (niv. 20 j26,7 au lieu de j26,9, niv. 30 j47,3 au lieu de j47,4) ; la
  régulière est 2 % plus rapide (j117,3 au lieu de j119,8), la posée 0,5 %.
- Simulateur : `BEFORE_WOOL=1` rejoue sans la Feutrerie ; `FLOW` suit maintenant `egg,truffle,wool`.

### 5. Le profil Accro++ : la base de chiffrage des prochains lots

**Règle de Flo (05/12) : on dimensionne pour Accro++, pas pour la régulière** (il le demandait dès le 15/11).

**Le profil** (`tools/farmSim.ts`, « Accro++ (Eloise) ») : le rythme de l'accro (11 visites de 15 min, de 8 h à 23 h,
toutes les 1 h 30), mais elle **ne vend jamais au marchand** (Eloise : 50 objets vendus en 20 jours), elle **utilise
les boosters qu'elle gagne** (n'en achète aucun), et elle **garde 100 000 🌰 de côté** avant d'acheter des styles de
bâtiments (Eloise avait 111 121 en poche). `ACCROPP="pas,durée,début,fin"` et `PP_CUSHION` essaient d'autres réglages ;
le profil imprime toujours son jour 20 « comme la sauvegarde » (`ELOISE=1` le fait pour tous, `ELOISE_DAY` change le jour).

**Calage** sur la sauvegarde d'Eloise du 05/12 (ferme ouverte le 15/11, donc jour 20), avec le contenu qu'elle avait
(`BEFORE_28=1` et l'ancienne table d'XP), graines 1 à 4 :

| au jour 20 | Eloise | Accro++ (graines 1 à 4) |
|---|---|---|
| niveau | 17 (10 390 XP dans le niveau) | 17 à 18 (6 600 à 13 900 XP ; une graine à 18) |
| Éloisettes gagnées (earn) | 319 657 | 287 000 à 341 000 |
| en poche | 111 121 | 42 000 à 83 000 |
| commandes servies (order) | 937 | 886 à 992 |
| objets livrés (deliver) | 6 826 | 8 200 à 8 800 (+ 24 %) |
| récoltés (harvest) | 16 988 | 21 900 à 25 500 (+ 36 %) |
| fabriqués (produce) | 9 039 | 10 400 à 11 600 (+ 22 %) |
| œufs / truffes / laines ramassés | 1 740 / 310 / 798 | 3 100 / 500 à 600 / 750 à 830 |
| colis ouverts | 331 | 267 à 305 |
| parcelles | 10 sur 10 | 10 sur 10 |
| en grange : œufs / laines / truffes / pommes / maïs | 839 / 535 / 232 / 187 / 105 | 2 000 à 2 400 / 550 à 640 / 410 à 510 / 550 à 750 / 2 200 à 4 800 |

Écarts connus : le modèle prend 18 poules et 10 cochons (Eloise : 10 et 5), d'où deux fois plus d'œufs et de
truffes ; il cueille ses pommiers à chaque visite et sème trop de maïs qu'il ne vend pas ; il achète 3 Cookiteries et
3 Moulins (Eloise : 2 et 1). Le reste (niveau, gains, commandes, laine, parcelles) tombe juste.

**Le calendrier Accro++ avec tout le contenu d'aujourd'hui** (lots 1 à 3, section 28 comprise, cochons de 4 h 30 ;
graines 1 à 4, `PLAY_ON=1` joue après le niv. 30 ; les dates d'achat et la saturation ont été mesurées juste avant le
changement des cochons, à un jour près) :

| | Accro++ | (régulière, pour mémoire) |
|---|---|---|
| niv. 10 / 15 | j7 / j14,7 | j14 / j29 |
| niv. 20 | **j27,6** | j60,6 |
| niv. 25 | **j38,4** | j88,7 |
| niv. 30 | **j48** | j115 |
| Éloisettes en poche au niv. 30 | **75 000 à 103 000** | ~120 000 |
| les 8 parcelles du sud | j16,5 (15 000) à **j48** (150 000, juste après le niv. 30) | |
| les 7 grandes pièces | pergola j7,5 … manège j54 à j58, labyrinthe **j75 à j78** | |
| les 115 styles de boutique | **j86 à j89** (579 000 🌰) | |
| ensuite | **~50 000 🌰 par jour** qui s'entassent (3,3 millions au j150) | |

**Ce qui sature (Accro++, jusqu'au niv. 30)** : la Filature (72 à 76 % du temps, 3 exemplaires ; pelotes parmi les
rares commandes refusées), le Fournil (55 à 68 %, ×3), l'Atelier de couture (42 à 59 %, ×2), la Laiterie (~50 %, ×3),
la Cookiterie (~42 %, ×3). Peu servies : Omeletterie (6 à 7 %), Moulin (11 à 13 %), Confiserie (13 à 16 %),
Feutrerie (15 à 17 %). Commandes : ~2 550 servies, attente moyenne 2,3 h, presque aucune refusée (œufs, pelotes,
pain). **Surplus qui restent en grange** (graine 1) : truffes 32 % au niv. 10-19 et **69 % au niv. 20-30** ; œufs ~20 % ;
laine 2 % puis 12 % ; le panier gourmand n'est jamais fabriqué (le modèle ne le prépare pas).

**À retenir pour les prochains lots** : Accro++ finit le contenu en **7 semaines** (niv. 30 à j47) et a tout acheté vers
**j87** ; après, plus rien ne retient ses Éloisettes (~50 000 par jour). Un lot de fin de partie se chiffre là-dessus :
de quoi occuper les jours 47 à 90 et dépenser des millions.

### 6. Moins de truffes (validé par Flo le 05/12, avec la table d'XP relevée telle quelle)

**Choix** : le cochon cherche **4 h 30 au lieu de 3 h** (`data/animals.ts`), toujours **une truffe par cochon** à chaque
ramassage, et un peu plus d'XP par cochon (7 au lieu de 5) : le geste et la récompense restent les mêmes, ils
reviennent moins souvent. Poids des truffes dans les commandes inchangé (4). Une partie en cours n'a rien à migrer :
un enclos nourri avant garde son `readyAt` déjà écrit et se ramasse à l'heure prévue (vérifié par farm-check).

Essais écartés (simulateur, graines 1 à 4) : 5 h ou 6 h divisaient par deux les truffes d'Accro++ mais en faisaient un
goulot (toutes utilisées dès le niv. 10, niv. 30 + 2,5 à 4,6 %), tout en accélérant la régulière et la posée de 2,5 à
3,5 % (moins de cookies pour cochons à cuire) ; 4 h ne changeait rien pour la régulière, dont les visites sont déjà
espacées de 4 h ou plus. Baisser le poids des truffes dans les commandes faisait remonter la part sans usage.

**MESURE** (moyenne des graines 1 à 4 ; « sans usage » = ni recette ni commande, ce qu'une joueuse garde en grange) :

| truffes sans usage | niv. 10-19 avant → après | niv. 20-30 avant → après |
|---|---|---|
| Accro++ | 346 (40 %) → **97 (16 %)** | 1 181 (66 %) → **637 (50 %)** |
| Accro | 438 (46 %) → 200 (29 %) | 1 596 (73 %) → 937 (61 %) |
| Régulière | 706 (58 %) → 520 (52 %) | 2 428 (82 %) → 1 846 (78 %) |

Aucun goulot : pour Accro++, 2 commandes refusées pour un fromage truffé sur toute la partie (sur ~2 600 servies),
attente moyenne inchangée (2,3 à 2,4 h). La régulière garde beaucoup de truffes : avec 4 visites par jour, ses cochons
attendent déjà plus de 4 h 30 entre deux visites ; seul moins de cochons (ou moins d'une truffe par cochon) y changerait
quelque chose, ce qu'on n'a pas voulu (le ressenti du ramassage).

**Rythme jusqu'au niv. 30** (avant → après) : Accro++ j47,3 → **j48,2 (+ 1,9 %)**, régulière j117,3 → j115,3 (- 1,7 %),
accro j54,3 → j55,0 (+ 1,3 %), posée j197,8 → j193,2 (- 2,3 %, à la limite, le bruit est de ± 1,5 %). Pas de nouvel
ajustement de la table d'XP. farm-check : **150** (le cochon de 4 h 30, et le repas commencé avant qui garde son heure).
Simulateur : `ANIMAL_TRY="pig:270:7"` essaie un autre temps et une autre XP pour un animal sans toucher au jeu.

## 29. Le marché de Noël et les grands projets (demande de Flo du 12/12, CODÉ le 12/12, non commité, pas joué sur téléphone)

Eloise est **niv. 20 au 28e jour** (12/12/2026), exactement le rythme Accro++ du simulateur (niv. 20 à j27,6). Flo :
« il faut rajouter du contenu impérativement », « viser un jeu très long sur plusieurs mois et l'année prochaine »,
et « bien penser à la place disponible » (aux dernières mises à jour elle avait manqué de place). Plan en trois
livraisons, durée **longue** choisie par Flo : (1) avant Noël, le marché de Noël et trois grands projets ; (2) les
niv. 31-40 ; (3) les niv. 41-50 (Accro++ niv. 50 vers début mai). Ce chapitre est la livraison 1.

### Les projets (data/projects.ts)

Un projet = des étapes ; on donne les objets quand on veut, les Éloisettes et l'XP à la fin de chaque étape, et
**chaque étape a maintenant sa récompense** (`ProjectStage.reward`, payée par `pay`). Champs neufs : `opens` (ce que
le projet ouvre, dit dès le premier jour, « À la clé : … ») et `season` (`MM-DD`, passe le nouvel an). Un projet
s'ouvre à son niveau (et dans sa saison) avec un dialogue de son villageois (`settle` → notice `project`) ; **ouvert,
il reste ouvert jusqu'au bout**, saison finie ou pas : rien ne se perd. Onglet Quêtes « Grands projets » (pastille
quand une étape peut être finie) : les ouverts d'abord, puis ceux à venir (un saisonnier seulement dans sa saison),
les finis en dernier.

| projet | qui | ouvre à | étapes | Éloisettes | XP | ce qu'il donne |
|---|---|---|---|---|---|---|
| Le marché de Noël | Mme Pivoine | niv. 12, du 01/12 au 06/01 | 6 | 67 000 | 8 000 | 8 décos de Noël (sucres d’orge, bonhomme de neige, sapin, traîneau, chalet), le **Mouton de Noël** (race légendaire, hors album), 1 terrain, 6 colis |
| L'école du village | Capucine | niv. 20 | 5 | 150 000 | 14 200 | 2 terrains, la Cloche de l'école, **une 4e tâche du jour**, 6 colis, boosters |
| La vieille halle | Léon | niv. 24 | 5 | 300 000 | 23 200 | 2 terrains, **la charrette de la halle**, 9 colis, sabliers |
| Le lac oublié | Basile | niv. 28 | 5 | 530 000 | 31 800 | 3 terrains, **l'étang de pêche** et 3 recettes, 12 colis, arrosoirs |

Les étapes mangent d'abord ce qui s'entasse dans sa grange (œufs : 120 + 250 + 400 + 500, truffes, laine), puis des
produits finis de tous les niveaux. Au total ~1,05 million d'Éloisettes (Accro++ en avait ~50 000 par jour sans
emploi une fois tout acheté).

### La place : 8 terrains offerts

La carte passe de 24 × 36 à **24 × 48** (`MAP_H`) : deux rangées de 4 parcelles de plus au sud, **données par les
projets** (`Reward.land`, `GIVEN_PARCELS = 8`, `save.landGifts`). Tant qu'un terrain est dû, toute parcelle voisine
de la ferme (hors rive) est proposée **gratuite** (« Terrain offert ») au lieu de son prix ; elle se défriche comme une
autre. Les 18 parcelles à acheter restent les mêmes, aux mêmes niveaux. Numéros des parcelles inchangés (indice =
py × 4 + px) : les sauvegardes se lisent telles quelles. Le décor des rangées existantes ne bouge pas (il ne dépend pas
de la hauteur de la carte).

### La charrette de la halle (farmOrders.ts, `CARTS`)

Deuxième charrette, rouge, posée près du portail quand la halle est finie (`ensureGifts`, qui pose aussi l'étang) :
4 sortes, 12 à 16 objets, paie 2,4 × la valeur (2,2 pour celle du marché), **toujours un colis**, peu d'XP (0,25 de
la valeur au lieu de 0,45, pour ne pas accélérer les niveaux), revient au bout de 6 h. Les fonctions de charrette
prennent l'id (`marketCart` par défaut) ; `save.hallCart`.

### La pêche (data/fish.ts, farmFishing.ts, farmFishingCard.ts)

L'étang (3 × 3, cadeau du lac) se remplit d'**un poisson par demi-heure, jusqu'à 8** (`save.pond`). Le toucher ouvre
la pêche : « Lancer la ligne », le bouchon flotte, une ombre approche, mordille, puis **ça mord** pendant 1,1 s :
toucher l'eau à ce moment attrape le poisson. Trop tôt ou trop tard, le poisson **reste dans l'étang** (rien de
perdu, pour une enfant). Perche (52 %, 4 XP), truite (30 %, 7 XP), écrevisse (14 %, 10 XP) vont à la grange ; le
**poisson d'or** (4 %, 25 XP) repart à l'eau et laisse 3 commandes moyennes d'Éloisettes, avec des confettis. Un
carnet de pêche compte les prises. Les commandes demandent les poissons une fois l'étang posé (jamais le poisson d'or).
Recettes : tourte au poisson (Fournil), galette à la truite (Crêperie), omelette aux écrevisses (Omeletterie).

### MESURE (simulateur, graines 1 à 4)

Le simulateur joue maintenant tous les projets (jour 0 = 15/11/2026, le marché ne s'ouvre qu'en saison), la
charrette de la halle, la pêche à chaque visite, la 4e tâche, les terrains offerts.

- **Rythme inchangé jusqu'au niv. 30** : Accro++ j47,5 à j48,5 (j47,5 avant). Les projets donnent 11 % de l'XP avant
  le niv. 30, mais ils mangent des produits et des Éloisettes que les commandes auraient pris : ça s'équilibre. Autres
  profils (graine 1) : régulière j111,3, accro j56,0, posée j194,8, dans le bruit d'avant.
- **Accro++** : marché de Noël fini j24 à j30, école j37 à j40, halle j48 à j56, lac j64 à j66 ; ~38 poissons par jour
  ensuite.

### Des niveaux 20 à 30 une fois et demie plus longs (demande de Flo du 12/12 : « une progression plus lente jusqu'au lvl 30 »)

Essais (Accro++, graines 1 et 2, XP des niv. 20 à 29 multipliée) : × 1,5 → niv. 30 à j57,5 ; × 1,8 → j63,5 ;
× 2,1 → j70 ; × 2,4 → j75,5. × 2,1 d'abord codé, puis écarté par Flo (« +50 % d'XP c'est beaucoup non ? ») : un
niveau tous les 4 jours au lieu de 2, elle l'aurait senti comme un frein. **Retenu : × 1,5**, soit **31 200 XP au
niv. 20, puis + 900 par niveau** (39 300 au niv. 29, `data/levels.ts`) : un niveau tous les 3 jours. La table des
niv. 31+ (livraison 2) devra partir en douceur d'environ 40 000 XP. Les niveaux 1 à 19 ne changent pas (Eloise les a passés). Une partie en cours n'a rien à migrer : l'XP
déjà gagnée dans le niveau reste, la barre a seulement un plus grand total. Les autres profils ralentissent d'autant
entre 20 et 30 ; on chiffre pour Accro++.

**MESURE** (Accro++, graines 1 à 4) : niv. 25 à j43,6-45,0, **niv. 30 à j56,9-58,8** (j47,5 avant) ; marché fini
j24-30, école j37-43, halle j51,5-53,3, lac j67,9-70,3.

**Calendrier d'Eloise** (jour 1 = 15/11 ; le marché et l'école s'ouvrent pour elle le 12/12) : marché fini vers le
20-24/12, école vers Noël, niv. 25 vers le 28/12, halle vers le 4-6/01, **niv. 30 vers le 10-12/01**, lac vers le
21-23/01. La livraison 2 (niv. 31-40) doit être en ligne **début janvier** (au plus tard le 8).

farm-check : **172** (saison du marché, ouverture des projets, chaque étape des quatre projets, terrains offerts,
charrette de la halle, étang, poisson d'or, 4e tâche, sauvegarde et vieille sauvegarde).

## 30. Les niveaux 31 à 50 (validé par Flo le 12/12, codé et publié le 12/12)

Proposition faite le 12/12 et validée (« ça me paraît top, on peut attaquer »), avec deux ajouts de Flo : **+10 à 15 %
d'XP vers les derniers niveaux** (viser le long terme) et **beaucoup de décos, surtout des trésors rares à trouver
dans les colis** (races d'animaux, styles de bâtiments, looks rares de décos : « elles aiment bien avoir des jolis
skins »). Points sans réponse pris selon la recommandation : tout le 31 → 50 en une livraison (en ligne avant le 08/01),
carte 24 × 72, une nouvelle villageoise (Hortense, la châtelaine), un colis de Gaston à mi-niveau dès le niv. 31.
Changement en codant : le Paon s'ouvre au niv. 46 (pas avec le château, plus simple et rien ne bloque) ; le château
donne le Paon blanc.

**Mesure de départ** (Accro++, graine 1, contenu du 12/12) : niv. 30 au jour 57 (10/01) ; après le niv. 30, ~14 800 XP
par jour avec le contenu actuel ; ~60 000 Éloisettes gagnées par jour aux jours 60-90 ; tout acheté vers le jour 110 ;
ferme utile au niv. 30 ~430 cases (40 machines, 22 enclos, 43 champs, 11 arbres, étang, charrettes) ; sans usage au
niv. 20-30 : plumes 83 %, lait de chèvre 72 %, miel 64 %, angora 51 %, truffes 49 % ; machines peu servies : Omeletterie
8 %, Moulin 12 %, Feutrerie 13 %, Savonnerie 17 %, Confiserie 19 %, Crêperie 20 %.

### Le plan (ids entre parenthèses)

- **Table d'XP** : 40 200 du niv. 30 au 31, puis × 1,105 par niveau (268 000 du 49 au 50). MAX_LEVEL 50. Calée au
  simulateur pour un niv. 50 à la mi-mai (le premier jet, × 1,085, donnait le 18/04 : la table finale demande 25 % d'XP
  de plus sur les niv. 31-50). Colis à mi-barre dès le niv. 31 (`save.halfParcel`). Au-delà de 100 000 XP, la barre
  compte en milliers (« 30 k / 180 k XP »), sinon le texte débordait.
- **Carte 24 × 72** : 16 parcelles au sud ; 10 vendues (niv. 31 à 49, un niveau sur deux, 175 000 à 400 000), 6 offertes
  par les projets.
- **Enclos agrandis** (`save.penSteps`, Boutique › Animaux › « Agrandir les enclos ») : par sorte d'animal, +1 place au
  niv. 33 puis +1 au niv. 41 (jamais avant le niveau de l'animal), prix 50 × puis 130 × le prix de l'enclos ; tous les
  enclos de la sorte en profitent. **La Cookiterie a un 4e exemplaire au niv. 33 et un 5e au niv. 41**
  (`EXTRA_COPIES`) : sans eux, les animaux en plus mouraient de faim faute de cookies et la ferme ralentissait au lieu
  d'accélérer (niv. 45 au 30/04 au lieu du 01/04 sans agrandissement).
- **Cultures** : pomme de terre (potato, 31), cacao (cacao, 32), menthe (mint, 36), rose (rose, 41), pastèque
  (watermelon, 45). **Arbres** : citronnier (lemon, 34), pêcher (peach, 43).
- **Animaux** : alpaga (alpaca, enclos alpacaPen, 33, laine d'alpaga), ânesse (donkey, écurie donkeyStable, 39, lait
  d'ânesse), paon (peacock, volière peacockAviary, 46, plume de paon) ; leurs cookies à la Cookiterie.
- **Machines** : Friterie (friery, 31), Chocolaterie (chocolatier, 32), Limonaderie (lemonade, 34), Pâtisserie
  (patisserie, 40), Parfumerie (perfumery, 42), Fabrique de jouets (toyWorkshop, 46).
- **Recettes** (38, plus 3 cookies) : voir data/machines.ts ; 14 dans des machines existantes (Moulin, Confiserie,
  Savonnerie, Crêperie, Feutrerie, Glacier, Couture, Omeletterie). Peu d'œufs (le produit le plus disputé) : 1 à 3 par
  recette, aucun dans le croissant.
- **Projets** : La fête foraine (fair, Jules, 32), La Chandeleur (chandeleur, Mme Pivoine, 20/01 → 15/02, niv. 25),
  La gare du village (station, Gaston, 37 : le petit train), La chasse aux œufs (easter, Capucine, 15/03 → 19/04,
  niv. 20 : Lapin de Pâques), Le vieux château (castle, Hortense, 42 : Paon blanc, style Royal), Le concours de la plus
  belle ferme (contest, Marthe, 48 : Coupe d'or). Peu d'Éloisettes, de la terre, des décos et des colis.
- **Le petit train** (cart `train`, la gare 4 × 2) : 3 wagons, chacun 2,2 commandes moyennes d'un produit brut, entre 5
  et 100 ; seulement ce qui s'entasse : produits des animaux sauf œufs et lait, fruits, poissons (`isTrainGood`) ;
  jamais une culture (un wagon de 900 blés vidait tous les champs). Chaque wagon chargé paie sa part ; le dernier
  apporte un colis et renvoie le train 8 h. Le train n'est en gare (dessiné) que quand il attend.
- **Trésors des colis** : 9 races (Poule soie, Vache des Highlands, Mouton arc-en-ciel, Cochon laineux, Chèvre
  chamoisée, Canard bleu, Alpaga rose, Âne de Provence, Paon vert) ; 5 styles de bâtiments (Pêche, Menthe, Bonbon, Nuit
  étoilée, Arc-en-ciel) ; 12 looks de décos ; 7 décos-trésors (maison champignon, hérissons, chouette sur sa souche,
  cheval à bascule, pique-nique des nounours, rond de fées, fontaine arc-en-ciel).
- **Boutique** : ~36 décos (une ou deux par niveau), 4 grandes pièces (Montgolfière 33 · 400 000, Grande roue 38 ·
  800 000, Château de conte 44 · 1,5 M, Arbre des fées 49 · 2,5 M), 3 styles (Scandinave 35, Colombages 41,
  Cottage 47).
- Tâches du jour (alpaga, ânesse, paon), médailles (Pêcheuse, Cheffe de gare, Grande collectionneuse 20/35/50), 15
  quêtes (Friterie → pièce montée du niv. 50 : « la Fermière légendaire »), une phrase sur le train dans l'aide.
- **Projets, en codant** : moins d'œufs (gare : plumes, lait de chèvre, truffes, miel au lieu de 800 œufs ; Pâques
  700 œufs en tout au lieu de 1 800 ; fête foraine 250 au lieu de 500) : avec 800 œufs, le château et Pâques ne
  finissaient jamais.
- **Balançoire** : seul un enfant assis se fait pousser ; avant, un grand venu s'asseoir à la place de Jules se faisait
  pousser (vu par farm-check quand Hortense est arrivée dans les promeneurs).

### Mesures (12/12, Accro++, graines 1 à 4, simulateur avec train, enclos agrandis et colis de mi-niveau)

| | graine 1 | graine 2 | graine 3 | graine 4 |
|---|---|---|---|---|
| niv. 30 | 12/01 | 12/01 | 11/01 | 11/01 |
| niv. 35 | 27/01 | 27/01 | 26/01 | 26/01 |
| niv. 40 | 18/02 | 18/02 | 17/02 | 17/02 |
| niv. 45 | 22/03 | 24/03 | 22/03 | 22/03 |
| **niv. 50** | **11/05** | **13/05** | **13/05** | **11/05** |
| projets 31-50 finis | 05/05 (concours) | 04/05 | 05/05 | 03/05 |
| dernier terrain | 01/05 | 05/05 | 01/05 | 03/05 |
| Château de conte · Arbre des fées | 21/05 · 18/06 | 23/05 · 21/06 | 26/05 · 25/06 | 20/05 · 19/06 |
| tous les styles achetés | j240 | j244 | j248 | j242 |
| trains remplis (sur 260 jours) | 137 | 98 | 54 | 108 |

- Un niveau tous les 3 jours environ du 31 au 39, tous les 6-7 jours du 40 au 45, tous les 10 jours du 45 au 50.
- Les grandes pièces : Montgolfière vers le 15/04, Grande roue entre le 25/04 et le 08/05, Château de conte et Arbre des fées après
  le niv. 50 (objectifs pour la suite, comme prévu). Enclos agrandis : 18 achetés, 838 800 Éloisettes.
- Album : 64 trésors, complet au jour 142 (04/04) pour la graine 1.
- Place au niv. 50 : machines 244 cases, enclos 270, champs 69, arbres 19, charrettes/gare/étang 21, décos (sans les
  doublons de trésors) 168 = **791 cases sur 1 656 (48 %)** : plus de la moitié de la terre reste pour les décos.
- farm-check : 184 vérifications, toutes bonnes (12 nouvelles : table d'XP, colis de mi-niveau, enclos agrandis,
  Cookiterie, train, sauvegardes, quêtes).
- Captures (scratchpad de la session, non gardées dans le dépôt) : planche de tous les nouveaux dessins passés par
  objectSprite ; ferme niv. 45 avec la gare ; bulle du train ; Boutique › Animaux › Agrandir les enclos ; aide.

### Passe de polish (demande de Flo du 12/12 : « des beaux rendus et détaillés, et pour des décors légendaires des petites animations »)

- Tous les nouveaux dessins repris (décos 31-49, pièces maîtresses, trésors, décos des projets, styles de bâtiments,
  alpaga, ânesse, paon et les 11 races rares) : ombrage, détails, mêmes tailles de dessin, donc rien ne bouge sur la
  carte. Le paon fait la roue en entier (image 1) ; les races légendaires ont perdu leurs étincelles dessinées, la
  scène les fait briller.
- Animations (`DecorAnimation {frames, ms}`, exportées par chaque module de dessin, `animationOf` dans farmArt.ts) :
  21 décos bougent (grande roue, montgolfière, château, arbre des fées, fontaine arc-en-ciel, cheval à bascule, rond de
  fées, hibou, statue de licorne, moulinets, saule, mangeoire, fontaine aux grenouilles, lac aux cygnes, guirlande
  d'étoiles, ballons, arbre à lanternes, barbe à papa, pêche aux canards, tourelle, bannières). L'image vient de
  l'horloge, décalée par objet ; rien ne bouge si l'appareil demande moins d'animations.
- Les trésors légendaires (décos, styles portés, races dans les enclos) scintillent : trois étoiles sur un cycle de
  1,5 s (`drawTwinkles`, farmScene.ts).
- Vérifié : tsc, farm-check (184, tout bon), build ; planches avant/après et ferme animée niv. 50 en captures.

### Les trésors des colis étalés par niveau (demande de Flo du 12/12 : « étale par niveau, garde les légendaires pour la fin »)

Mesure d'abord (simulateur, `LOT4_FROM_DAY=55` : les nouveaux trésors n'arrivent qu'avec la mise à jour du 08/01) :
sans étalement, ~22 des 33 nouveaux trésors tombaient en janvier, la plupart dans les deux semaines suivant la mise à
jour, puis presque plus rien à chasser de février à mai. Eloise adore débloquer : la chasse doit durer jusqu'au niv. 50.

`TREASURE_LEVEL` (data/parcels.ts) : le niveau dès lequel un trésor peut sortir d'un colis (`isPrizeOpen`) ; une race
attend aussi son animal, une variante de déco sa déco (`treasureLevel`, farmParcels.ts). L'album montre « Dès le
niveau X » sous un trésor pas encore ouvert.

| niv | trésors | niv | trésors |
|---|---|---|---|
| 31 | maison champignon, style pêche | 39 | pique-nique des oursons |
| 32 | vache des Highlands, hamac arc-en-ciel | 40 | style bonbon |
| 33 | hérissons | 41 | canard bleu, carrosse citrouille |
| 34 | poule soie, style menthe | 43 | **cabane des fées** (légendaire) |
| 35 | cheval à bascule | 44 | **fontaine arc-en-ciel** (légendaire) |
| 36 | souche au hibou, cochon laineux | 45 | rond de fées |
| 37 | roulotte de cirque | 46 | **mouton arc-en-ciel** (légendaire) |
| 38 | chèvre chamoisée | 47 | **style arc-en-ciel** (légendaire) |
|  |  | 48 | style étoilé |

Déjà étalés par leur animal ou leur déco : alpaga rose 33, saule d'automne 35, trampoline étoilé 36, licorne
arc-en-ciel 37, cerisier blanc 38, ânesse de Provence et glycine blanche 39, grenouilles d'or 40, château gonflable
arc-en-ciel 42, cygnes noirs 45, paon vert 46.

Mesure (Accro++, graines 1 à 4, nouveaux trésors dès le 08/01) : trouvés en moyenne **11 en janvier, 11 en février,
5,5 en mars, 2,5 en avril, 3 en mai** ; album complet **10/05, 18/05, 19/05, 21/05** (niv. 50 les 11-13/05) ; les
derniers sont le style étoilé, le style arc-en-ciel et le mouton arc-en-ciel. `NO_TREASURE_LEVEL=1` rejoue l'avant.
farm-check : 186 vérifications (2 nouvelles : chaque trésor attend son niveau, les légendaires en dernier).

## 31. La patinoire et des grands projets deux fois plus longs (demande de Flo du 20/12, codé le 20/12, non commité, pas joué sur téléphone)

Le 20/12 (jour 36), Eloise est **niv. 22** et a **fini le marché de Noël et l'école**, ouverts pour elle le 12/12 :
deux projets en 8 jours au plus. Le simulateur Accro++ mettait 8 jours pour le marché seul et 11 pour l'école : sur
les projets, elle va **environ deux fois plus vite** que lui (ses réserves d'œufs, de laine et de truffes règlent des
étapes entières d'un coup). Ses niveaux, eux, suivent la prévision. Sans rien faire, elle n'avait plus aucun projet
jusqu'à la halle (niv. 24, vers le 26/12). Flo : « go patinoire, ×2 sur halle et lac et les suivants ».

### La patinoire (Jules, `rink`)

Saison du **15/12 au 31/01**, niv. 20 ; comme le marché, **une fois ouverte elle reste ouverte jusqu'au bout** : rien
ne force à la finir à temps (Flo l'a demandé). Seulement des produits d'un niveau 20 (farm-check le vérifie), surtout
à long minuteur, peu de rouet ni de couture (voir plus bas). 180 000 Éloisettes, 14 200 XP au total.

| étape | demande | gagne |
|---|---|---|
| Déblayer la neige | pain 80, omelette aux truffes 50, jus de carotte 60 | 2 colis |
| Des patins pour tout le monde | tapis de laine 25, chaussons 40, moutons de feutre 20, laine 250 | 4 lanternes de glace |
| La buvette chaude | tarte potiron 30, tarte aux pommes 40, bonbons au miel 50, crème 60, œufs 350 | igloo, 4 sabliers |
| Les guirlandes lumineuses | sucres d’orge 40, pelotes 30, coussins 6, miel 80, truffes 120 | cygne de glace, 2 colis |
| La grande soirée sur la glace | pulls 10, écharpes 15, fraisiers 30, glaces cerise 40, fromages de chèvre 40, plumes 150 | **Petite patinoire**, **Poule à bonnet**, 3 colis, 6 engrais |

Dessins (farmArtProjects.ts, fin du fichier) : **Lanterne de glace** 1 × 1 (bougie qui luit la nuit), **Igloo** 2 × 2
(tunnel éclairé), **Cygne de glace** 1 × 1 (un reflet qui court, 4 images), **Petite patinoire** 3 × 3 (berge de
neige, glace, barrière en bois, deux lampadaires et une guirlande qui clignote, **deux enfants qui patinent en rond**,
16 images à 180 ms). Toutes vues pareilles de tous les côtés. **Poule à bonnet** (farmArtAnimals.ts, `bonnetHen`) :
la poule blanche avec un bonnet rouge à pompon à la place de la crête et une écharpe bleue ; légendaire, hors album
comme le Mouton de Noël.

**Moins de fil (20/12).** Eloise râle sur le fil à la Filature (2 copies au niv. 22, la 3e au niv. 25) : l'étape 4
demandait 8 tissus (24 fils, 8 × 3 h de Filature), remplacés par 40 sucres d'orge (Confiserie). La patinoire garde
30 pelotes, 6 coussins, 10 pulls et 15 écharpes.

### Les projets suivants ×2

Halle, lac, fête foraine, Chandeleur, gare, chasse aux œufs, château, concours : **objets ×2 et XP ×2** (la même XP
par objet donné). Deux exceptions, trouvées à la mesure :

- **Le rouet et la machine à coudre ×1,5 seulement** (pelotes, fil, tissu, fil angora, écharpes, coussins, pulls,
  peluches, ponchos, éventails, robes de bal). Une seule chaîne de machines à longs minuteurs : doublée, elle faisait
  des murs (la dernière étape de la halle attendait **25 jours** ses pulls dans le simulateur).
- **Éloisettes ×2 sauf pour la halle et le lac**, qui gardent les leurs (300 000 et 530 000) : elles étaient déjà
  calées sur le surplus d'Accro++. Doublées, les deux projets attendaient des semaines **l'argent**, et plus les
  objets. Les projets 31-50 demandent peu d'Éloisettes : eux sont doublés.

Sans l'XP ×2, le niv. 45 arrivait deux semaines plus tard : les projets mangent des produits qui seraient allés aux
commandes.

### MESURE (simulateur Accro++, graines 1 à 4 ; `STAGE_LOG=1` affiche la fin de chaque étape et l'objet arrivé en dernier)

| | avant | après |
|---|---|---|
| niv. 30 | 11-12/01 | 14-15/01 |
| niv. 40 | 17-18/02 | 19-21/02 |
| niv. 45 | 22-24/03 | 22-23/03 |
| **niv. 50** | **11-13/05** | **11-14/05** |
| patinoire finie | — | j48,8-53,7 (le simulateur fait l'école en même temps) |
| halle finie | j50,5-53,3 | j63,3-73,5 |
| lac fini | j67,9-73,6 | j90,3-91,6 |
| fête foraine · Chandeleur · gare | j70 · j70 · j91 | j81-83 · j79-81 · j100-104 |
| château · concours | j123 · j172 | j142-146 · j181-201 |

Pour Eloise (deux fois plus rapide que le simulateur sur les projets, une estimation) : patinoire vers le 28-30/12,
halle vers le 10/01, lac vers la fin janvier, la Chandeleur à partir du 20/01 par-dessus.

farm-check : **190** vérifications (4 nouvelles : saison de la patinoire, ouverture le 20/12 puis encore ouverte en
février, ses décos et sa poule, des objets d'un niveau 20).

## 32. Revendre les décorations (demande d'Eloise du 20/12, codé le 20/12, non commité, pas joué sur téléphone)

Eloise a besoin d'Éloisettes et veut revendre des décos. Fait :

- **Prix de revente = la moitié du prix de la Boutique** (`DECOR_SELL_SHARE` 0,5 dans farmMap.ts, arrondi en
  dessous, 1 au moins), comme le marchand qui paie la moitié de la valeur des produits. Une déco reçue (trésor,
  projet, colis) se revend au même prix qu'une achetée. Jamais une source de gain : racheter coûte le double.
- **Où** : en mode Aménager, une déco touchée montre « Vendre » à côté de « Ranger » ; une déco rangée se vend
  depuis la Boutique (toucher sa carte, puis « Vendre » à côté de « Poser »), une seule ou toutes celles en réserve.
  Toujours une fenêtre de confirmation qui dit le montant (« Garder » pour annuler).
- Ce qui est posé dessus (pot sur une barrière, lanterne...) n'est pas vendu : il part dans les décos rangées.
- Seules les décos se vendent (ni machines, ni enclos, ni arbres, ni boîte aux lettres, ni charrettes).
- Une déco de grand projet vendue avant la fin de son projet ne se rachète pas avant : la fenêtre le dit
  (`canBuyBack`). Les autres se rachètent toujours (trésors : dès qu'ils sont dans l'album).
- La vente ne compte pas comme Éloisettes gagnées (médailles et quêtes comptent le travail de la ferme). Le charme
  baisse naturellement, la déco n'étant plus sur la carte.
- La barre de boutons sous l'objet passe sur deux lignes si l'écran est trop étroit (5 boutons sur une déco à
  styles, 4 à moins de ~380 px) au lieu de sortir de l'écran.

farm-check : **195** vérifications (5 nouvelles : prix de revente, vente depuis la carte avec ce qui est posé
dessus, pas deux fois ni une machine, vente depuis la réserve, rachat possible ou non).

## 33. Dézoomer plus loin (demande de Flo du 20/12, codé le 20/12, non commité, pas joué sur téléphone)

La ferme fait maintenant 24 × 72 cases : la vue d'ensemble n'en montrait plus qu'un bout.

- **Zoom le plus lointain 26 → 34 cases** sur le petit côté de l'écran (`ZOOM_TILES.farthest`), et le bouton « Vue
  d'ensemble » va à **26 au lieu de 22**. Sur un téléphone en portrait, une ferme qui va jusqu'en bas tient entière.
  La limite « jamais au-delà de la forêt peinte » reste : une petite ferme s'arrête plus tôt.
- **La forêt des côtés passe de 12 à 20 cases** (`GROUND_SIDE` ; 12 au-dessus et en dessous, `GROUND_MARGIN`) :
  sur un écran large (PC, tablette en paysage), c'était elle qui bloquait déjà à ~26. Les 8 colonnes ajoutées ont
  **leur propre graine** (sol : `mulberry32(23)`, arbres et fougères : `mulberry32(79)`) et le grain du sol garde ses
  anciennes coordonnées : aucun arbre, aucune fleur, aucune touffe ne bouge sur la ferme d'Eloise.
- **Calage net** : au repos, le zoom se cale sur une échelle où un pixel du dessin fait un nombre entier de pixels
  d'écran. Sur un écran à 1 pixel par point, la plus lointaine nette était à 28 cases (2 pixels) et le zoom y
  revenait : au-delà de la dernière échelle nette, la vue reste maintenant où on l'a mise (un peu moins nette).

Coût : le sol mis en cache passe de 768 × 1 536 à 1 024 × 1 536 pixels, ~200 arbres de plus hors de l'écran (non
dessinés). Captures téléphone 390 × 844, PC 1 600 × 900, tablette 1 180 × 820 : pas de couture visible.

## 34. Les ambiances, et Noël (demande de Flo du 20/12, tout validé, codé le 20/12, non commité, pas joué sur téléphone)

Flo veut pouvoir changer l'ambiance de la ferme (sol, arbres...), avec une ambiance de Noël à débloquer et d'autres
plus tard. **Décisions de Flo** : des ambiances **en lot** (pas sol et arbres au choix séparément) ; Noël est
**offert à qui a fini le marché de Noël** ; la neige va **partout**, la ferme comprise ; les sources proposées pour les
suivantes conviennent (voir plus bas).

### Ce qu'une ambiance habille

Le sol (herbe de la ferme, prairie, sol de forêt, ruisseau, route), les arbres sauvages, fougères et rochers, la friche
encore sur la ferme (ronces, souches, rochers : des obstacles), et ce qui vole (papillons ou flocons). **Jamais** ce que
la joueuse a posé : cultures, bâtiments (ils ont leurs styles), barrières, décos, arbres fruitiers. La mare de pêche
reste liquide. Une ambiance à la fois, choisie dans le menu **⋯ > Ambiance** (fiche comme celle des styles : une
grande vignette, une tuile par ambiance, « Choisir cette ambiance »).

### Le code

- `data/ambiances.ts` : le catalogue (`AMBIANCES`, id, nom, une ligne, le grand projet qui l'offre).
- `farmAmbiance.ts` : `ownsAmbiance` (calculé : le projet est fini, rien à tenir à jour), `currentAmbiance` (le choix,
  s'il est toujours possédé, sinon le printemps), `wearAmbiance`, et l'annonce une seule fois (`ambiancesSeen`).
- Sauvegarde : `ambiance?` et `ambiancesSeen?`, absents pour le printemps et les vieilles sauvegardes ; une valeur
  inconnue est jetée.
- `farmArt.ts` : le sol prend un `GroundLook` (toutes ses couleurs, celles des détails, de la route et du fond).
  **Une ambiance ne change que les couleurs** : chaque fleur, touffe ou caillou reste à sa place, tiré par la même
  graine. `SPRING_LOOK` reprend exactement les couleurs d'avant.
- `farmArtAmbiance.ts` : le look de Noël, `snowy()` (la neige posée sur n'importe quel dessin : trois rangs de blanc
  et un d'ombre sous chaque bord du contour qui regarde le ciel, et les verts clairs des feuillages tournent à la
  neige), les sapins à guirlande, la lueur des ampoules, la vignette de la fiche.
- `farmScene.ts` : le sol repeint au changement d'ambiance (la clé de terrain de farmScreen la contient), flocons à la
  place des papillons, ruisseau sans reflets mouvants quand il est gelé, guirlandes qui luisent la nuit.

### Noël

Neige tassée et blanche sur la ferme, plus profonde et plus bleue dans la prairie (la limite de la ferme et les
terrains à vendre se lisent toujours), ombre bleutée sous la forêt ; cristaux de glace et brins de houx à la place
des fleurs ; herbes sèches qui dépassent ; ruisseau gelé aux berges enneigées ; route de neige tassée ; arbres,
fougères, rochers, ronces et souches enneigés. **Deux sapins sur trois de la lisière** (à 3 cases de la terre
ouverte) portent une guirlande de 4 couleurs ; la nuit, chaque ampoule luit et respire doucement (un souffle en
~6 s, rien ne clignote). **Flocons** sur toute la vue (un pour 7 cases carrées, 600 au plus), qui descendent en
dérivant, calés sur le monde (ils ne glissent pas quand on déplace la vue) ; aucun en mouvement réduit.

**Arrivée** : quand le marché est fini (ou s'il l'était déjà, comme pour Eloise), Mme Pivoine le dit une fois :
« Faire tomber la neige ! » la met tout de suite, « Plus tard » la laisse dans le menu.

### Les suivantes (sources validées par Flo, rien de codé)

Automne (Boutique, en Éloisettes), Cerisiers (trésor rare des colis de Gaston), Été / Provence (niveau ou grand
projet), Forêt enchantée (légendaire : colis ou dernier projet). Chacune = un `GroundLook`, l'habillage des arbres
sauvages et ce qui vole ; « Suivre les saisons » possible une fois les quatre saisons dessinées. Les sources autres
qu'un projet demandent d'ajouter la possession (achat, album) à `ownsAmbiance`.

farm-check : **203** vérifications (8 nouvelles : printemps seul au départ, Noël refusé avant le marché, possédé et
annoncé une fois après, porté puis gardé à la sauvegarde, retour au printemps, une ambiance plus possédée n'est pas
portée, valeur inconnue jetée, chaque ambiance vient d'un vrai projet). Captures téléphone de jour, de nuit, de près,
de loin et de la fiche : `tools/drive.mjs`.

## 35. Check d'équilibrage au niveau 22, et une 4e Bergerie (demande de Flo du 20/12 ; seul le 1 validé, codé le 20/12)

**Le check** (simulateur Accro++, qui atteint le niv. 22 au jour 36 comme Eloise, et un calcul étape par étape des
jours de machine, de bêtes et de champs si elle ne faisait que ça) :

- **La laine est le seul produit toujours à sec** entre les niveaux 20 et 33 : 15 moutons au plus (3 bergeries)
  jusqu'au premier agrandissement d'enclos (niv. 33), stock à 0 dans le simulateur au jour 36, quand les œufs
  (~1 800), les pommes (~1 800) et le maïs (> 15 000) s'empilent. La patinoire 2 (laine 250 + tapis, chaussons,
  moutons de feutre) coûte ~3,3 jours de laine pure ; la laine revient dans l'école 2, la halle 3 (400), la fête
  foraine 3, la gare 1, le lac 4, plus le rouet, le feutre et les commandes.
- **Murs sur une machine unique** (le ×2 du 20/12 n'a épargné que rouet et couture) : la Savonnerie à la halle 4
  (~5,6 jours, 2e Savonnerie au niv. 28), la Crêperie fin janvier (Chandeleur + lac ~14 jours, 2e au niv. 31), le
  Glacier à la halle 5 (~2,5 jours). Proposé : ×1,5 au lieu de ×2 pour ces machines, ou leur 2e exemplaire avancé.
  **Non retenu pour l'instant.**
- Rythme : ~3 jours par niveau jusqu'au 30, 3-4 jusqu'au 40, 6 du 40 au 45, **10 du 45 au 50** (fin mars à mi-mai),
  avec des niveaux maigres (44, 47-49) ; creux sans machine ni animal du 26 au 30, comblé par les projets.
  Éloisettes : ~28 000 par jour vers le niv. 22-25, rarement plus de 10 000-70 000 en poche (terrains et projets) ;
  la récompense de niveau (300 à 750) vaut moins de 2 % d'une journée. Proposé : les prochaines ambiances dans les
  niveaux 45-50, une récompense de niveau plus forte. **Non retenu pour l'instant.**
- Les quêtes de l'histoire demandent 1 à 5 objets : rien à farmer de ce côté.

**Fait : une 4e Bergerie au niveau 26** (`EXTRA_COPIES.sheepfold`, comme les 4e et 5e Cookiteries), soit 20
moutons au lieu de 15. La fenêtre du niveau 26 l'annonce (« 4e exemplaire : Bergerie »). Mesure (graines 1 à 4) :
laine produite du niv. 20 au 30 3 516 → ~3 900 (+12 %, la bergerie n'arrivant qu'au 26) ; la halle finie vers
j60-62 au lieu de j75 (graine 1), son étape laine plus tôt ; dates de niveaux inchangées (niv. 50 le 12-13/05).
Elle n'aide pas la patinoire 2, où Eloise est maintenant (niv. 22). farm-check : **204** (1 nouvelle : 4e Bergerie
au 26, pas de 5e, l'étable reste à trois).
