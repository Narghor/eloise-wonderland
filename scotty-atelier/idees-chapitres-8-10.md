# Idées pour les chapitres 8 à 10 (à valider)

Propositions écrites le 2026-12-27, pendant que Florian et Eloise testaient les chapitres 1 et 2. Rien n'est codé : chaque chapitre se valide avant d'être écrit.

Règles suivies (voir README.md) : trois sortes de salles (devinette, réflexion, mini-jeu), jamais de calepin, le hasard ne gagne pas, des visuels plutôt que des messages, une difficulté qui monte encore d'un cran après les chapitres 6 et 7.

Pour varier, aucune de ces salles ne reprend une mécanique déjà utilisée dans les chapitres 1 à 7 : il y a déjà deux salles où l'on pousse des caisses, plusieurs chemins qui passent une seule fois par chaque case, un Mastermind, un taquin, des mélanges de couleurs, du tir, des engrenages, un jeu de mémoire de mélodie.

## Le fil de l'histoire

La fin du jeu, déjà écrite et publiée, dit qu'au lever du soleil « il manque un rouage… et une plume noire est restée accrochée à sa place » : c'est la porte ouverte vers une deuxième aventure. Donc Plume-Noire, le corbeau bibliothécaire du chapitre 3, nargue Scotty sur les toits et dans la galerie mais s'échappe toujours ; le dernier boss est le Baron somnambule ; le rouage manquant reste le mystère de la fin. Le Baron n'est pas méchant : il est juste très fatigué. (Fil adapté le 2026-12-27 ; introductions et conclusions écrites dans adventure.js.)

- **Chapitre 8, Les toits** : Scotty court sur les toits sous la lune, Plume-Noire le nargue de cheminée en cheminée. Nouvelle alliée : Suie, une chauve-souris ramoneuse, qui voit dans le noir.
- **Chapitre 9, La galerie des portraits** : les ancêtres du Baron suivent Scotty des yeux. Dans un tableau, Dame Moustache, la chatte de l'arrière-grand-mère du Baron, lui chuchote des secrets.
- **Chapitre 10, La chambre du Baron** : le Baron ronfle, l'horloge est arrêtée sur minuit sur sa table de chevet. Il faut la remonter et l'emporter sans réveiller personne. Au lever du soleil, le Baron se réveille… et découvre qu'il a très bien dormi.

## Chapitre 8, Les toits

| # | Salle | Type | Pattes | L'idée |
|---|---|---|---|---|
| 1 | La lucarne | devinette | 1 | La lucarne est coincée par le vent. Une tuile branlante, une fois glissée, fait levier. Entrée en matière. |
| 2 | Les cheminées coulissantes | réflexion | 3 | Façon Rush Hour : des cheminées couchées coulissent dans leur sens sur le toit plat ; dégager le passage de Scotty jusqu'au bord. Avec annulation. On tâtonne, on voit le blocage se défaire. |
| 3 | Le bonneteau | mini-jeu | 2 | Plume-Noire cache la clé sous un des trois pots de cheminée et les mélange de plus en plus vite. Suivre le bon pot des yeux, trois manches. Une erreur relance la manche (le corbeau ricane 😏). |
| 4 | Le cerf-volant | capteur | 2 | Incliner le téléphone pour guider un cerf-volant entre les girouettes jusqu'à la clé. Sans capteur : maintenir à gauche ou à droite. |
| 5 | Les cordes à linge | réflexion | 2 | Façon « Untangle » : des cordes à linge relient des crochets ; déplacer les crochets pour qu'aucune corde n'en croise une autre. Les croisements rougissent, ils s'éteignent quand c'est démêlé. Très visuel, se résout en tâtonnant. |
| 6 | Suie la ramoneuse | devinette | 2 | Une chauve-souris coincée dans une cheminée. La fumée de chaque cheminée monte d'une couleur : suivre la fumée qui ne monte pas tout droit (elle passe par un conduit commun). Rencontre de l'alliée. |
| 7 | Les gouttières | mini-jeu | 2 | Une averse : faire pivoter des bouts de gouttière en temps réel pour mener l'eau au tonneau, pendant que les gouttes tombent. Adresse et coup d'œil. |
| 8 | Les fils de couleur | réflexion | 3 | Façon « Flow » : relier chaque paire de lanternes de même couleur par un fil, sans croiser, en remplissant toute la grille du toit. Grille 6×6 au plus : difficile, mais on essaie en traçant au doigt. |
| 9 | Le ricochet | mini-jeu | 2 | Lancer une pelote de laine qui rebondit sur les cheminées pour décrocher la clé du girouette. Viser, voir la trajectoire au premier rebond, ajuster. Trois pelotes, puis Suie les rapporte (attente visible). |
| 10 | Plume-Noire | boss | 3 | Poursuite : le corbeau se pose sur des cheminées selon un motif qui se répète et s'allonge. Toucher la cheminée où il va se poser avant lui. Trois vies (plumes) ; à la fin, il lâche… une fausse clé et s'envole vers la galerie. |

## Chapitre 9, La galerie des portraits

| # | Salle | Type | Pattes | L'idée |
|---|---|---|---|---|
| 1 | Les regards | devinette | 1 | Tous les portraits regardent le même endroit du mur : la latte cachée est là. |
| 2 | Les sept différences | mini-jeu | 2 | Deux portraits presque identiques du Baron ; trouver les différences avant que la bougie fonde. Une mauvaise touche fait fondre la bougie plus vite (le hasard ne paie pas). |
| 3 | Le tableau en morceaux | réflexion | 2 | Un tableau découpé en carrés tournés : toucher un carré le tourne d'un quart ; reconstituer l'image. Facile à comprendre, assez long pour se sentir malin. |
| 4 | Le mikado | mini-jeu | 2 | Des pinceaux entassés : ne retirer que ceux qui sont tout en haut, sans faire bouger les autres. Un pinceau du dessous fait tout trembler et en remet un sur le tas. |
| 5 | Dame Moustache | devinette | 2 | La chatte du portrait ne parle qu'à qui lui fait la révérence : imiter sa pose (incliner le téléphone, ou toucher dans l'ordre les gestes qu'elle montre). Rencontre de l'alliée. |
| 6 | 1, 2, 3, soleil | mini-jeu | 2 | Les statues de la galerie avancent quand on ne les regarde pas. Avancer vers la porte quand le garde-statue se retourne, s'arrêter net sinon. Rythme et nerfs. |
| 7 | Les anneaux du cadre | réflexion | 3 | Un cadre à trois anneaux concentriques, chacun gravé de morceaux de dessin ; certains anneaux en entraînent un autre en tournant. Reformer le blason. On tâtonne, chaque essai se voit. |
| 8 | Les chapeaux des ancêtres | réflexion | 3 | Une grille 4×4 de portraits : coiffer chacun d'un chapeau pour qu'aucune ligne ni colonne n'ait deux fois le même. Quelques chapeaux sont déjà posés. 4×4 : de tête, sans feuille. |
| 9 | La bougie et les ombres | capteur | 2 | Incliner la bougie pour que l'ombre d'une statue forme un chiffre sur le mur. Sans capteur : glisser la bougie au doigt. |
| 10 | Le portrait vivant | boss | 3 | Plume-Noire s'est caché dans un des tableaux. À chaque éclair, un détail change dans la galerie : trouver lequel, trois manches de plus en plus subtiles. Une erreur rallume la galerie au début de la manche. |

## Chapitre 10, La chambre du Baron

| # | Salle | Type | Pattes | L'idée |
|---|---|---|---|---|
| 1 | Les rideaux | devinette | 1 | Tirer le bon rideau pour qu'un rayon de lune éclaire l'horloge. |
| 2 | Les ronflements | mini-jeu | 2 | Avancer seulement pendant les ronflements du Baron (on les entend et on les voit : un nuage de « Z »). S'arrêter quand il se tait, sinon il se retourne et Scotty recule. |
| 3 | Le parquet qui grince | réflexion | 2 | Certaines lattes grincent : la lune les éclaire une seconde, dans l'ordre d'un chemin ; mémoriser et refaire le chemin. Chaque grincement réveille un peu le Baron (jauge). |
| 4 | Le solitaire des boutons | réflexion | 3 | Les boutons dorés de la veste du Baron, sur un petit plateau en croix : sauter un bouton par-dessus un autre pour le retirer, jusqu'à n'en garder qu'un. Petit plateau, annulation : on tâtonne. |
| 5 | La boîte à musique | mini-jeu | 2 | La berceuse du Baron s'est déréglée : remettre les picots sur le cylindre pour rejouer l'air qu'on entend. On écoute, on essaie, chaque note se voit. |
| 6 | L'oreiller | capteur | 2 | Glisser la clé sous l'oreiller sans le faire bouger : incliner doucement le téléphone (ou maintenir le doigt) pour garder la bulle d'équilibre au centre. |
| 7 | Le nid de Plume-Noire | devinette | 3 | Sur le baldaquin, le nid du corbeau, plein d'objets brillants. Retrouver la clé de l'horloge parmi les leurres grâce à ce qu'on sait d'elle (indices dans la chambre). Recherche d'objet, avec le doigt qui fouille. |
| 8 | Les aiguilles | réflexion | 3 | Remettre l'horloge à l'heure : chaque indice de la chambre (ombre du cadran solaire sur le tapis, bougie à moitié fondue, coq qui attend sur le rebord) donne une partie de l'heure. Observation, pas de calcul. |
| 9 | Le dernier ressort | mini-jeu | 2 | Remonter l'horloge : tourner la clé au bon rythme (ni trop vite, ni trop lent), comme le crochetage mais en continu. |
| 10 | L'aube | boss | 3 | Le Baron somnambule se lève et garde son horloge en dormant : un boss en trois phases qui reprend en plus dur une mécanique des toits, de la galerie et de la chambre (suivre des yeux, repérer un changement, avancer au rythme des ronflements). À la fin, l'horloge sonne et le soleil se lève. |

## Ce que j'aimerais que tu me dises

- Le fil de l'histoire te plaît-il (Plume-Noire complice, Suie, Dame Moustache, un Baron pas méchant) ?
- Les salles qui t'attirent le plus, et celles à retirer.
- Faut-il garder un chapitre « répit » plus facile au milieu (par exemple le 9) avant la fin ?
