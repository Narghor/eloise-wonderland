import { el } from './dom';
import { openReading } from './help';
import { readGame, writeGame } from './save';

// -----------------------------------------------
// WHAT'S NEW: the updates told to the players
// -----------------------------------------------
// Add the new update at the top of UPDATES when publishing: its id changing lights the button up.

const SEEN_ID = 'changelogSeen';

interface Update {
  /** Unique, never reused: the last one read is remembered by it. */
  id: string;
  date: string;
  news: string[];
}

const UPDATES: Update[] = [
  {
    id: '2026-12-29-scotty-chapitre-6',
    date: '29 décembre',
    news: [
      '🐱 Scotty : le chapitre 6 est ouvert ! Dans la salle d’armes, Boulon la petite armure t’attend… et Sire Cliquetis aussi. Ça se corse !',
      '💡 Scotty : les consignes de toutes les salles ont été réécrites pour être claires du premier coup. Et les indices se méritent maintenant : le premier arrive après une minute de recherche.',
    ],
  },
  {
    id: '2026-12-27-scotty-chapitres-3-5',
    date: '27 décembre (le soir)',
    news: ['🐱 Scotty : trois nouveaux chapitres ! La bibliothèque de Plume-Noire, la serre de Gourmande et les cachots du Sergent Croûton t’attendent, avec des énigmes plus corsées. Et partout, le jeu réagit maintenant quand tu touches quelque chose (et ton téléphone vibre, sur Android).'],
  },
  {
    id: '2026-12-27-scotty',
    date: '27 décembre',
    news: ['🐱 Nouveau jeu : Scotty, chat de cape et d’épée ! Le Baron Ronchon a volé l’horloge qui fait lever le soleil… Aide Scotty à la reprendre, des remparts jusqu’aux cuisines du château. Chaque salle réussie rapporte des pièces à ton compagnon. Certaines énigmes sont vraiment coriaces : les indices sont là si besoin.'],
  },
  {
    id: '2026-12-21-canetons-expert',
    date: '21 décembre',
    news: ['🦆 Canetons pressés : les prés Expert ont été repensés de fond en comble. Cliquer vite ne suffira plus, il va falloir comprendre qui attend qui !'],
  },
  {
    id: '2026-12-20-maison-sous-sol-pompon',
    date: '20 décembre (tard le soir)',
    news: [
      '🏠 Maison : il se passe des choses sous tes pieds… La maison s’agrandit, et quelqu’un de très timide attend qu’on lui ouvre la bonne porte.',
      '✨ Maison : tes meubles préférés peuvent maintenant se faire beaux. Regarde dans chaque pièce, juste sous la décoration.',
      '👑 Compagnon : des trésors légendaires viennent d’arriver dans la boutique… et certains bougent !',
      '🦆 Canetons pressés : les prés Expert se sont corsés. Il va falloir réfléchir un coup de plus avant chaque balade !',
      '⏳ Canetons pressés, Bus Bazar, Duo et Bouteilles de sable : quand un niveau met un peu de temps à se préparer, une petite fenêtre te le dit maintenant, au lieu de te laisser attendre sans savoir pourquoi. Et si l’attente est longue, tu peux annuler.',
    ],
  },
  {
    id: '2026-12-20-ruche-sans-fin-defis',
    date: '20 décembre (le soir)',
    news: [
      '🐝 La Ruche, à la demande d’Eloise : fini les niveaux, place à une ruche sans fin ! Choisis sa taille et son nombre de couleurs (ou une ruche toute prête), puis tiens le plus longtemps possible : une nouvelle couleur arrive toutes les 40 piles. Chaque tuile envolée compte pour ton record et te rapporte des pièces, sans limite.',
      '🔗 La Ruche : les tuiles se rassemblent toujours de la façon qui fait le plus d’enchaînements, et ne s’envolent qu’une fois tous les enchaînements finis. Le miel a disparu.',
      '🌟 Défi du jour : tous les jeux arrivés en novembre et décembre entrent dans la ronde des défis !',
      '🥕 Le Potager a quitté le site.',
    ],
  },
  {
    id: '2026-12-20-ferme-bergerie',
    date: '20 décembre (suite)',
    news: ['🐑 Ferme : la laine manque toujours ? Une 4e bergerie t’attendra au niveau 26 : cinq moutons de plus pour filer, feutrer et tricoter !'],
  },
  {
    id: '2026-12-20-ferme-patinoire',
    date: '20 décembre',
    news: [
      '⛸️ Ferme : brr, il fait si froid que la mare du village a gelé… Jules a une idée, et il compte sur toi ! Des surprises d’hiver t’attendent au bout.',
      '🌰 Ferme : une déco ne te plaît plus ? Tu peux maintenant la revendre à moitié prix en mode Aménager, même celles rangées dans ta réserve.',
      '🔭 Ferme : ta ferme a bien grandi ! Tu peux maintenant dézoomer beaucoup plus loin pour l’admirer en entier.',
      '❄️ Ferme : la ferme peut changer d’ambiance… et au village, quelqu’un prépare une surprise à celles qui ont fait briller le marché de Noël.',
    ],
  },
  {
    id: '2026-12-13-style-ferme-gravite-vis',
    date: '13 décembre',
    news: [
      '🖌️ Ferme : le bouton Style refonctionne ! Touche un bâtiment ou une déco dans Aménager pour changer son style.',
      '🔩 Vis à vis : la gravité est plus juste. Une plaque tenue par une seule vis bascule jusqu’en bas et pend tout droit sous sa vis : elle peut libérer des vis… ou en cacher d’autres. Une plaque sans vis tombe jusqu’en bas du plateau.',
    ],
  },
  {
    id: '2026-12-12-ferme-niveau-50',
    date: '12 décembre (suite)',
    news: [
      '🌟 Ferme : 20 nouveaux niveaux, jusqu’au niveau 50 ! De nouvelles graines, de nouveaux animaux, de nouvelles machines et plein de recettes à découvrir en jouant.',
      '🏰 Le village a de grands projets pour les mois qui viennent… Mme Pivoine t’en dira plus, et certains t’offriront des terrains en plus.',
      '🎁 Gaston a trouvé de nouveaux trésors pour ses colis. Ils arrivent au fil des niveaux : l’album te dit à partir de quand chercher chacun.',
      '🎈 De nouvelles décos, dont certaines qui bougent… et quelques-unes qui brillent.',
    ],
  },
  {
    id: '2026-12-12-ferme-grands-projets',
    date: '12 décembre',
    news: [
      '🎄 Ferme : Mme Pivoine prépare le marché de Noël du village, du 1er décembre au 6 janvier ! Aide-la en six étapes et gagne des décos de Noël (sucres d’orge, bonhomme de neige, sapin, traîneau, chalet) et le Mouton de Noël, avec son bonnet. Une fois commencé, il t’attend jusqu’à ce que tout soit prêt.',
      '🏫 Trois grands projets pour le village : l’école (niveau 20), qui t’offre une 4e tâche du jour, la vieille halle (niveau 24), qui t’envoie sa propre charrette avec un colis à chaque fois, et le lac oublié (niveau 28), qui te creuse un étang de pêche. Chaque étape a sa récompense, et les projets t’offrent 8 terrains de plus au sud de la ferme : de la place pour toutes tes décos !',
      '🎣 À l’étang, lance ta ligne et touche l’eau quand ça mord : perche, truite, écrevisse… et peut-être le poisson d’or, qui laisse plein d’Éloisettes. Trois nouvelles recettes de poisson, et un carnet de pêche à remplir.',
      '⭐ Les niveaux 20 à 30 demandent un peu plus d’XP : il y a tant à faire entre deux niveaux !',
    ],
  },
  {
    id: '2026-12-06-ruche-pile-posee',
    date: '6 décembre',
    news: [
      '🐝 La Ruche, à la demande d’Eloise : les tuiles de même couleur viennent maintenant sur la pile que tu poses, au lieu de partir ailleurs. Pose une pile d’une seule couleur à côté d’une pile à deux couleurs pour les séparer et préparer de belles réactions en chaîne ! Les niveaux ont été réglés pour cette nouvelle règle, et l’Expert passe à 9 couleurs.',
    ],
  },
  {
    id: '2026-12-05-duo',
    date: '5 décembre (suite)',
    news: [
      '👯 Nouveau jeu : Duo ! Remplis la grille avec Eloise et ton compagnon : jamais trois pareils à la suite, autant de chacun dans chaque ligne et chaque colonne, et jamais deux lignes identiques. Touche une fois une case pour Eloise, deux fois pour ton compagnon. Chaque erreur coûte un cœur, et l’Expert en 12×12 va te faire réfléchir !',
    ],
  },
  {
    id: '2026-12-05-maison-feuilles-ferme',
    date: '5 décembre',
    news: [
      '🏡 Maison : un grenier s’ouvre sous le toit, avec un Atelier et une Salle de bain ! Douze nouveaux meubles (et autant de poses pour l’album), huit décos murales, des papiers peints et des sols, quatre graines et 17 recettes, dont une bûche de Noël aux marrons. Et deux nouveaux visiteurs : Pastel, une chatte peintre, et Bulle, un petit pingouin qui ne sait pas nager.',
      '🍂 Six nouveaux lieux de feuilles à balayer : le potager, le chemin des champignons, la cour de l’école, le kiosque à musique, le jardin japonais et le manège, chacun avec sa déco à gagner.',
      '🚜 Ferme : la grange est triée par sorte et montre aussi ce qui est à zéro. Une Omeletterie et une Feutrerie donnent enfin une utilité aux œufs, aux truffes et à la laine. La ferme s’agrandit vers le sud, avec 8 parcelles de plus à partir du niveau 16, et de nouveaux paliers de charme.',
      '🚌 Bus Bazar : l’Expert se renouvelle, avec 13 nouveaux dessins, 5 motifs et 8 formes de route.',
      '🔩 Vis à vis : les plaques tenues par une seule vis basculent vers le bas. Les étoiles ne comptent plus les vis que le niveau oblige à mettre en réserve.',
      '🐝 La Ruche : toutes les piles de même couleur qui se touchent se rassemblent, sur la pile où c’est le plus avantageux. Le Moyen, le Difficile et l’Expert ont plus de couleurs.',
    ],
  },
  {
    id: '2026-11-27-vis-archipel-ruche',
    date: '27 novembre',
    news: [
      '🔩 Nouveau jeu : Vis à vis ! Des plaques de couleur empilées tiennent par des vis. Dévisse celles que rien ne recouvre : chacune file dans la boîte de sa couleur, sinon elle attend dans la réserve. Une plaque sans vis tombe… mais si la réserve déborde, c’est perdu !',
      '🏝️ Nouveau jeu : Archipel ! Relie toutes les îles par des ponts, autant que le chiffre de chaque île, sans jamais croiser deux ponts. Chaque archipel n’a qu’une seule solution, et chaque erreur coûte un cœur.',
      '🐝 Nouveau jeu : La Ruche ! Pose des piles de tuiles dans la ruche : les couleurs pareilles se rejoignent toutes seules, et 10 tuiles d’une même couleur s’envolent. Garde de la place, et fais fondre le miel qui colle certaines alvéoles !',
    ],
  },
  {
    id: '2026-11-26-canetons-pelotes',
    date: '26 novembre',
    news: [
      '🦆 Nouveau jeu : Canetons pressés ! Touche une famille de canards : la maman file droit devant vers la mare et ses canetons la suivent. Mais personne ne recule, alors choisis bien l’ordre pour vider le pré !',
      '🧶 Nouveau jeu : Pelotes emmêlées ! Fais glisser les pelotes de laine pour démêler leurs fils, jusqu’à ce qu’aucun ne se croise.',
      '🚌 Bus Bazar : les boules coulent maintenant vers le bas comme du sable, et les bus avalent d’un coup toute une série de leur couleur.',
    ],
  },
  {
    id: '2026-11-26-bus-bazar',
    date: '26 novembre',
    news: [
      '🚌 Nouveau jeu : Bus Bazar ! Une foule de boules colorées forme un dessin ou un joli motif. Envoie les bus sur la route : chacun fait monter les boules de sa couleur qui sont face à lui, et les autres se resserrent contre la route. Attention aux embouteillages, la route n’a que quelques places !',
    ],
  },
  {
    id: '2026-11-18-ferme-styles-decos',
    date: '18 novembre',
    news: [
      '🏠 Tes bâtiments peuvent changer de style ! Chaumière, Provence, Bord de mer, Forêt et Chalet s’achètent en Éloisettes, bâtiment par bâtiment (Aménager, touche un bâtiment, puis Style). Gaston cache aussi quatre styles rares dans ses colis : Cerisier, Sucre glace, Hiver et Doré.',
      '🪨 Un 3e lot de 21 décos : muret de pierre et porte ronde, torches et bocaux à lucioles à poser sur les barrières, marelle, toboggan, tipi, cascade de rocaille, roulotte… jusqu’au carrosse fleuri.',
      '✨ Douze décos ont maintenant une version rare à trouver dans les colis : roses bleues, banc des amoureux, lanterne de fée, puits aux souhaits, bassin aux lotus… Une fois trouvée, elle peut habiller toutes tes décos du même genre, avec le bouton Style.',
    ],
  },
  {
    id: '2026-11-18-ferme-animaux',
    date: '18 novembre',
    news: ['🐣 Les animaux de la ferme font peau neuve : plus grands, tout ronds, avec de grands yeux brillants et des joues roses, et les races rares aussi ! À la petite mare, les promeneurs nourrissent maintenant des canetons.'],
  },
  {
    id: '2026-11-17-ferme',
    date: '17 novembre',
    news: [
      '🐔 Un seul repas par enclos : toutes les bêtes mangent et produisent en même temps.',
      '✨ Les races rares s’enfilent comme des costumes : touche un enclos et choisis quelle bête porte quelle race, plus besoin d’un nouvel enclos.',
      '🌾 Le moulin fait 2 farines à la fois, et le puits, la balançoire et la fontaine ne prennent plus que 2 cases.',
    ],
  },
  {
    id: '2026-11-16-grand-lot-decos',
    date: '16 novembre',
    news: [
      '🌷 Un grand lot de décos pour la ferme : tulipes, lavande, tournesols, un hamac avec un chat qui dort dedans, des guirlandes qui s’allument la nuit, un bassin aux nénuphars, un pont de jardin… Et sept grandes pièces à s’offrir avec tes Éloisettes, de la pergola fleurie au labyrinthe de haies !',
      '🌳 Les arbres ne prennent plus que la case de leur tronc, et les portraits des villageois sont plus jolis.',
    ],
  },
  {
    id: '2026-11-16-promeneurs-jeux',
    date: '16 novembre',
    news: ['🦆 Les promeneurs s’amusent encore plus : ils nourrissent les canards, pêchent dans la mare, font un vœu à la fontaine, tirent l’eau du puits, montrent les oiseaux du nichoir et se balancent. Un grand vient même pousser Jules sur la balançoire !'],
  },
  {
    id: '2026-11-16-promeneurs-decos',
    date: '16 novembre',
    news: ['☕ Les promeneurs s’installent à la ferme : ils s’assoient sur les bancs, prennent le thé et respirent les fleurs. Et les villageois ont enfin un nez !'],
  },
  {
    id: '2026-11-16-promeneurs',
    date: '16 novembre',
    news: [
      '🚶 La ferme : des villageois viennent maintenant se promener chez toi, de préférence sur les chemins, et s’arrêtent pour admirer tes décos. Plus ta ferme a de charme, plus ils sont nombreux. Touche-les : ils te laissent un petit pourboire. Si tu préfères être tranquille, tu peux les désactiver dans le menu ⋯.',
    ],
  },
  {
    id: '2026-11-16-ferme',
    date: '16 novembre',
    news: ['🌻 Refonte et lot de contenu pour la ferme'],
  },
  {
    id: '2026-11-15-ferme',
    date: '15 novembre',
    news: [
      '🌻 Nouveau jeu : la Ferme ! Sème, récolte, élève tes animaux, fais tourner tes machines et prépare les commandes des villageois, qui viennent les chercher en personne. Agrandis ta ferme, décore-la comme tu veux, et guette le facteur Gaston : il dépose des colis surprises.',
      '🏡 La maison : les 18 décos murales sont redessinées, plus grandes et plus détaillées.',
    ],
  },
  {
    id: '2026-11-15',
    date: '15 novembre',
    news: [
      '🍳 La maison : le livre de recettes est refait. Trois onglets (Prêtes, À compléter, Plus tard), et chaque recette dit ce qui manque et où le trouver.',
      '🍳 La maison : 24 nouvelles recettes, 59 en tout.',
    ],
  },
  {
    id: '2026-11-12',
    date: '12 novembre',
    news: [
      '🐱 Elomew : les salons Expert demandent beaucoup plus de réflexion.',
      '🐍 Le Regard de Medusa : chaque colonne de Medusa s’ajoute maintenant au gain des lignes. Les tours gratuits arrivent un peu moins souvent, mais rapportent bien plus.',
    ],
  },
  {
    id: '2026-11-09',
    date: '9 novembre',
    news: [
      '🐍 Le Regard de Medusa : moins frustrante, et l’écran plein paie plus gros.',
    ],
  },
  {
    id: '2026-11-07',
    date: '7 novembre',
    news: [
      '🍂 Les feuilles : les niveaux continuent après le 10, sans fin, avec de plus en plus de feuilles.',
      '🍂 Les feuilles : elles ne disparaissent plus après une longue partie.',
      '🦢 Origami : 12 nouveaux modèles, du Lapin à l’Avion.',
      '🎨 Coloriage : écarte deux doigts pour zoomer sur les petits détails.',
      '🎂 Pâtisserie : chaque gâteau se trouve avec les indices, sans jamais deviner.',
      '🎰 Casino : une pièce donne maintenant 100 jetons.',
      '📖 Eloise’s Book : plus le symbole spécial est rare, plus les tours gratuits rapportent.',
    ],
  },
  {
    id: '2026-11-06',
    date: '6 novembre',
    news: [
      '🏡 La maison : nouveaux meubles et nouvelles décorations, tout redessinés.',
      '🃏 Blackjack : les conseils de pro restent visibles pendant la partie.',
      '🎰 Casino : chaque machine se souvient de ta dernière mise.',
    ],
  },
  {
    id: '2026-11-05',
    date: '5 novembre',
    news: ['🐱 Nouveau jeu : Elomew, les chats et leurs coussins.', '🎨 Nouveaux jeux : le Coloriage et le carnet de pixel art.'],
  },
  {
    id: '2026-11-04',
    date: '4 novembre',
    news: ['🍂 Les feuilles : un deuxième herbier, des trésors plus rares et des animaux à croiser.'],
  },
];

/** The home button; it shines while the latest update has not been read. */
export function changelogButton(): HTMLElement {
  const button = el('button', { class: 'changelog-button', type: 'button' }, '✨ Nouveautés');
  button.classList.toggle('is-new', readGame(SEEN_ID) !== UPDATES[0].id);
  button.addEventListener('click', () => {
    writeGame(SEEN_ID, UPDATES[0].id);
    button.classList.remove('is-new');
    openReading(
      'Les nouveautés',
      UPDATES.map((update) => el('section', { class: 'changelog-update' }, el('h3', { text: update.date }), el('ul', {}, ...update.news.map((line) => el('li', { text: line }))))),
      'Merci !',
    );
  });
  return button;
}
