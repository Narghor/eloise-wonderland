'use strict';

/* Aventure 1 : le château endormi.
   Ce fichier donne l'histoire, les chapitres et les objets du sac.
   Les salles de chaque chapitre sont dans chapitreN.js (une ligne par fichier dans index.html). */

Game.registerAdventure({
  id: 'chateau',
  kicker: 'Aventure 1',
  title: 'Le château endormi',
  subtitle: 'Le Baron Ronchon a volé l’horloge qui fait lever le soleil. Scotty va la reprendre.',
  ending: 'Le soleil se lève enfin sur Bourg-Moustache. Mais au fond de l’horloge, il manque un rouage… et une plume noire est restée accrochée à sa place.',

  items: {
    canne: {
      name: 'Canne à pêche',
      icon: '<svg viewBox="0 0 40 40"><path d="M6 36 L32 4" stroke="#a8753f" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="29" r="4" fill="#555c78"/><path d="M32 4 Q36 18 30 24" stroke="#ddd" stroke-width="1" fill="none"/><path d="M30 24 q-3 3 0 5" stroke="#bbb" stroke-width="1.5" fill="none"/></svg>',
    },
    allumettes: {
      name: 'Allumettes',
      icon: '<svg viewBox="0 0 40 40"><rect x="8" y="18" width="24" height="14" rx="2" fill="#c0392b"/><rect x="10" y="20" width="20" height="10" fill="#e9d3a8"/><path d="M15 18 V8 M21 18 V6" stroke="#e9d3a8" stroke-width="2"/><circle cx="15" cy="8" r="2.4" fill="#b8342f"/><circle cx="21" cy="6" r="2.4" fill="#b8342f"/></svg>',
    },
    plume: {
      name: 'Plume noire',
      icon: '<svg viewBox="0 0 40 40"><path d="M6 34 Q14 10 34 6 Q26 24 6 34 Z" fill="#1d1d26"/><path d="M6 34 L34 6" stroke="#6a6a80" stroke-width="1.2"/></svg>',
    },
    saucisse: {
      name: 'Saucisse',
      icon: '<svg viewBox="0 0 40 40"><rect x="5" y="14" width="30" height="12" rx="6" fill="#b5523b"/><path d="M10 17 q3 3 6 0 M20 17 q3 3 6 0" stroke="#7e3221" stroke-width="1.5" fill="none"/><path d="M5 20 h-3 M35 20 h3" stroke="#e9d3a8" stroke-width="2"/></svg>',
    },
  },

  chapters: [
    {
      id: 'c1',
      title: 'Les remparts',
      intro: 'Au village, une horloge magique fait lever le soleil chaque matin.\n\nMais le Baron Ronchon déteste être réveillé : il l’a volée et cachée dans son château. Depuis, il fait nuit tout le temps.\n\nScotty, chat de cape et d’épée, a promis de la rapporter. « Un baron à berner ? Considérez que c’est fait. »',
      outro: 'Le hibou ronfle sur son perchoir. Scotty se faufile par une meurtrière… et retombe sur ses pattes au milieu des cuisines, où ça sent drôlement bon.',
    },
    {
      id: 'c2',
      title: 'Les cuisines',
      intro: 'Scotty retombe au milieu des cuisines. Des marmites fument encore… et dans un bocal, une petite souris tambourine contre le verre.',
      outro: 'Pépite sur le chapeau, Scotty grimpe l’escalier secret. En haut, une odeur de vieux papier et de poussière : la bibliothèque du Baron.',
    },
    {
      id: 'c3',
      title: 'La bibliothèque',
      intro: 'En haut de l’escalier, la bibliothèque du Baron : des livres jusqu’au plafond, et pas une bougie allumée.\n\nQuelque part dans le noir, un corbeau croasse. « Plume-Noire, le bibliothécaire du Baron, chuchote Pépite. Il ne dort jamais. »',
      outro: 'Derrière la porte vitrée, l’air est tiède et humide. On entend de l’eau couler. Scotty frétille des moustaches : il adore l’eau.',
    },
    {
      id: 'c4',
      title: 'La serre',
      intro: 'Derrière la porte vitrée, la serre du Baron : il y fait tiède, ça sent la terre mouillée, et des fontaines chantent partout.\n\nScotty, qui adore l’eau, saute à pieds joints dans la première flaque. Pépite soupire.\n\nDans un coin, une toute petite lumière clignote, prisonnière d’une toile d’araignée : une luciole appelle à l’aide.',
      outro: 'Gourmande, la plante carnivore du Baron, ronfle, repue. Lumignon la luciole voltige devant Scotty : sous la serre, un escalier humide descend vers les cachots. « J’éclairerai le chemin », promet-il.',
    },
    {
      id: 'c5',
      title: 'Les cachots',
      intro: 'Tout en bas, il fait noir comme dans un four. Heureusement, Lumignon brille de tout son petit corps.\n\nDans les cellules, des animaux du village : le Baron les a enfermés parce qu’ils faisaient trop de bruit le matin. Le coq, le chien du boulanger, une famille de grenouilles…\n\nScotty dégaine son épée : « Personne ne reste en cage ce soir. »',
      outro: 'Les prisonniers libérés font une haie d’honneur. Le coq, ému, promet de chanter pour Scotty dès que le soleil reviendra. Au bout du couloir, un escalier grimpe vers la salle d’armes.',
    },
    {
      id: 'c6',
      title: 'La salle d’armes',
      intro: 'En haut de l’escalier, la salle d’armes du Baron : des épées par centaines, des boucliers, et des armures alignées comme des soldats.\n\nScotty se sent tout de suite chez lui. Mais à son passage, les heaumes tournent la tête en grinçant.\n\nAu bout du rang, une toute petite armure d’écuyer lui fait signe : « Psst ! Je m’appelle Boulon. Si tu m’huiles les genoux, je te montre le chemin. »',
      outro: 'Sire Cliquetis, le champion du Baron, s’écroule en un tas de ferraille qui ronfle. Boulon salue Scotty bien bas. Derrière les râteliers, une échelle grimpe vers une tour d’où s’échappe une fumée violette.',
    },
    {
      id: 'c7',
      title: 'La tour de l’alchimiste',
      intro: 'La fumée violette vient d’un laboratoire plein de fioles qui bouillonnent toutes seules.\n\nPenché sur un chaudron, un vieux crapaud à lunettes : Maître Grimoald, l’alchimiste du Baron. C’est lui qui prépare les tisanes qui font dormir le Baron jusqu’à midi.\n\n« Pas touche à mes potions ! » coasse-t-il. Pépite renifle une fiole et éternue des bulles roses.',
      outro: 'Grimoald a bu sa propre potion : le voilà têtard, faisant des bulles vexées dans un bocal. Par la lucarne, Scotty voit les toits du château luire sous la lune. Quelque part là-haut, on entend un tic-tac : l’horloge est tout près.',
    },
    {
      id: 'c8',
      title: 'Les toits',
      intro: 'Par la lucarne, Scotty se hisse sur les toits. La lune est énorme, le vent siffle entre les cheminées, et le tic-tac de l’horloge semble venir de partout à la fois.\n\nSur une girouette, une silhouette noire ricane : Plume-Noire ! « Tu cherches quelque chose, le chat ? Attrape-moi d’abord ! »\n\nDans une cheminée, une petite voix tousse : quelqu’un est coincé là-dedans.',
      outro: 'Plume-Noire s’envole en lâchant une fausse clé, vexé. Suie la chauve-souris montre une verrière à Scotty : « Le tic-tac vient d’en bas, de la galerie des portraits. » Scotty se glisse par la verrière.',
    },
    {
      id: 'c9',
      title: 'La galerie des portraits',
      intro: 'La galerie des portraits est longue, sombre et silencieuse. Des dizaines d’ancêtres du Baron fixent Scotty depuis leurs cadres dorés… et leurs yeux bougent.\n\nDans un petit tableau, une chatte en robe de bal bâille : « Dame Moustache, pour vous servir. Il y a longtemps qu’un chat n’était pas venu me voir. »\n\nTout au bout, une plume noire dépasse d’un cadre.',
      outro: 'Démasqué, Plume-Noire jaillit du tableau et file par une porte entrebâillée. Dame Moustache soupire : « Il va chez le Baron. Faites vite, le jour ne va plus tarder. » Derrière la porte, un ronflement énorme fait trembler les rideaux.',
    },
    {
      id: 'c10',
      title: 'La chambre du Baron',
      intro: 'La chambre du Baron Ronchon : un lit immense, des rideaux de velours, et le Baron lui-même, bonnet de nuit sur la tête, qui ronfle comme une forge.\n\nSur la table de chevet, l’horloge magique est arrêtée sur minuit. Il faut la remonter et l’emporter sans réveiller personne.\n\nPépite chuchote : « Et surtout, pas un bruit. »',
      outro: 'Le premier rayon de soleil entre par la fenêtre. Le Baron s’étire, ouvre un œil… et sourit : « Tiens, j’ai très bien dormi. » Scotty salue de son chapeau et rapporte l’horloge au village, avec Pépite, Lumignon, Boulon et tous les autres.',
    },
  ],
});
