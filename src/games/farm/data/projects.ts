import { atLevel, type ItemId, type PersonId, type ProjectId, type Reward, type Unlock } from './types';

// -----------------------------------------------
// GREAT PROJECTS (docs/ferme.md 7.9 and 29)
// -----------------------------------------------
// Several deliveries to restore a place of the village; each one opens something for the farm. Items are given a few
// at a time, the Eloisettes when the stage is complete. Sized for Accro++ (Eloise's real pace): several days each,
// beside the orders, and fed first with what piles up in her barn (eggs, truffles, wool).

export interface ProjectStage {
  text: string;
  items: Partial<Record<ItemId, number>>;
  nuts: number;
  xp: number;
  /** Given when the stage is complete, on top of its XP. */
  reward?: Reward;
}

export interface Project {
  id: ProjectId;
  who: PersonId;
  name: string;
  intro: string;
  done: string;
  /** What the whole project opens, said from its first day. */
  opens: string;
  unlock: Unlock;
  /** Opens only between these days ('MM-DD', over the new year when `from` is after `to`); once open, it stays until done. */
  season?: { from: string; to: string };
  stages: ProjectStage[];
}

export const PROJECTS: readonly Project[] = [
  {
    id: 'bridge', who: 'basile', name: 'Le vieux pont',
    intro: 'Réparer le vieux pont ouvre la rive, à l’est de la ferme.',
    done: 'Le pont est réparé : la rive est ouverte !',
    opens: 'deux terrains à acheter sur la rive',
    unlock: atLevel(10),
    stages: [
      { text: 'Nourrir les ouvriers', items: { bread: 15 }, nuts: 0, xp: 150 },
      { text: 'Graisser les vieilles poulies', items: { butter: 10 }, nuts: 500, xp: 200 },
      { text: 'La fête de mi-chantier', items: { strawberry: 20, cheese: 5 }, nuts: 0, xp: 250 },
      { text: 'Les fanions du pont', items: { fabric: 5 }, nuts: 1000, xp: 400 },
    ],
  },
  {
    id: 'christmas', who: 'pivoine', name: 'Le marché de Noël',
    intro: 'Cette année, je veux le plus beau marché de Noël du canton ! Prends ton temps : il restera ouvert jusqu’à ce que tout soit prêt.',
    done: 'Quelle fête ! Les chalets brillaient jusqu’au bout de la place. Joyeux Noël, et merci du fond du cœur !',
    opens: 'un terrain offert, des décos de Noël et le Mouton de Noël',
    unlock: atLevel(12), season: { from: '12-01', to: '01-06' },
    stages: [
      { text: 'Des bonnets pour les marchands', items: { yarn: 12, wool: 60 }, nuts: 2000, xp: 700, reward: { decor: { candyCane: 4 } } },
      { text: 'Le pain d’épices', items: { bread: 40, honey: 30, egg: 120 }, nuts: 5000, xp: 900, reward: { decor: { snowman: 1 }, parcels: 1 } },
      { text: 'Les cadeaux sous le sapin', items: { feltSlippers: 15, feltSheep: 12, honeyCandy: 15 }, nuts: 10000, xp: 1200, reward: { decor: { christmasTree: 1 } } },
      { text: 'Le grand repas', items: { truffleOmelette: 25, cheese: 20, pumpkinPie: 10, appleJuice: 25 }, nuts: 10000, xp: 1500, reward: { decor: { sleigh: 1 }, parcels: 2 } },
      { text: 'Mille lumières', items: { strawberryJam: 20, truffleCheese: 10, meringue: 30 }, nuts: 25000, xp: 1700, reward: { decor: { christmasChalet: 1 } } },
      { text: 'Le réveillon', items: { strawberryCake: 12, fabric: 4, truffle: 40 }, nuts: 15000, xp: 2000, reward: { breeds: ['christmasSheep'], land: 1, parcels: 3 } },
    ],
  },
  {
    id: 'school', who: 'capucine', name: 'L’école du village',
    intro: 'Le toit de l’école fuit et le poêle est froid… Les enfants rêvent d’une vraie rentrée. Tu nous aides à la réparer ?',
    done: 'La cloche a sonné, et tout le monde a couru en classe ! Les enfants te préparent une petite tâche de plus chaque jour.',
    opens: 'deux terrains offerts et une 4e tâche du jour',
    unlock: atLevel(20),
    stages: [
      { text: 'Refaire le toit', items: { omelette: 60, bread: 50 }, nuts: 30000, xp: 1400, reward: { parcels: 1 } },
      { text: 'Réchauffer la classe', items: { wool: 150, woolRug: 12, yarn: 25 }, nuts: 20000, xp: 2600, reward: { land: 1 } },
      { text: 'La cantine', items: { egg: 250, goatCheese: 20, truffleOmelette: 35, carrotJuice: 40 }, nuts: 20000, xp: 2800, reward: { parcels: 2 } },
      { text: 'Les fournitures', items: { fabric: 8, feltSheep: 35, lollipop: 40 }, nuts: 40000, xp: 3600, reward: { boosters: { hourglass: 4, fertilizer: 6 } } },
      { text: 'La fête de la rentrée', items: { cherryIce: 30, blueberryPie: 20, meringue: 60, scarf: 12 }, nuts: 40000, xp: 3800, reward: { decor: { schoolBell: 1 }, land: 1, parcels: 3 } },
    ],
  },
  {
    id: 'hall', who: 'leon', name: 'La vieille halle',
    intro: 'Dans le temps, on venait de tout le canton vendre sous la halle du village. Sa charpente tient encore : on la relève ?',
    done: 'La halle est debout, et elle est pleine ! Elle t’enverra sa propre charrette, avec un colis à chaque fois.',
    opens: 'deux terrains offerts et une 2e charrette, celle de la halle',
    unlock: atLevel(24),
    stages: [
      { text: 'Relever la charpente', items: { truffleOmelette: 50, tomatoJuice: 60, bread: 80 }, nuts: 60000, xp: 2800, reward: { parcels: 2 } },
      { text: 'Garnir les étals', items: { honey: 80, lavender: 120, cushion: 8 }, nuts: 40000, xp: 4400, reward: { land: 1 } },
      { text: 'La foire aux bêtes', items: { egg: 400, truffle: 120, wool: 200, goatMilk: 120 }, nuts: 50000, xp: 5000, reward: { parcels: 2, boosters: { hourglass: 4 } } },
      { text: 'Les premiers marchands', items: { nougat: 20, honeyCandle: 15, lavenderSoap: 25, truffleCheese: 35 }, nuts: 60000, xp: 5200, reward: { parcels: 2 } },
      { text: 'L’inauguration', items: { sweater: 12, angoraYarn: 15, strawberryCake: 25, blueberryIce: 30 }, nuts: 90000, xp: 5800, reward: { land: 1, parcels: 3 } },
    ],
  },
  {
    id: 'lake', who: 'basile', name: 'Le lac oublié',
    intro: 'Derrière les ronces, il y a un lac. Mon grand-père y pêchait tous les dimanches. Si on le réveillait ?',
    done: 'L’eau est claire et les poissons sont revenus ! Je t’ai creusé un étang à la ferme : sors ta canne !',
    opens: 'trois terrains offerts et l’étang de pêche, avec trois nouvelles recettes',
    unlock: atLevel(28),
    stages: [
      { text: 'Débroussailler les berges', items: { crepe: 50, appleJuice: 60, truffleOmelette: 60 }, nuts: 100000, xp: 4200, reward: { land: 1 } },
      { text: 'Construire le ponton', items: { thread: 50, honeyCandle: 25, goatCheese: 50 }, nuts: 80000, xp: 5600, reward: { parcels: 3 } },
      { text: 'Le grand pique-nique', items: { egg: 500, truffleGalette: 25, jamCrepe: 25, cherryIce: 40 }, nuts: 80000, xp: 6000, reward: { land: 1, boosters: { wateringCan: 2 } } },
      { text: 'Les voiles des barques', items: { fabric: 20, angoraYarn: 25, woolRug: 25 }, nuts: 120000, xp: 7500, reward: { parcels: 4 } },
      { text: 'La fête du lac', items: { pizza: 40, layerCake: 6, plushie: 6, truffleCheese: 40 }, nuts: 150000, xp: 8500, reward: { land: 1, parcels: 5 } },
    ],
  },
  // -----------------------------------------------
  // LEVELS 31 TO 50 (docs/ferme.md 30)
  // -----------------------------------------------
  // Few Eloisettes (they pile up already): land, decorations, parcels and something new to do. Two come with the
  // seasons (Candlemas, Easter) and give no land, since a player may miss their season.
  {
    id: 'fair', who: 'jules', name: 'La fête foraine',
    intro: 'Les forains arrivent au village ! Il leur manque de tout pour monter les stands. On les aide ?',
    done: 'Les manèges tournent, ça sent la barbe à papa… C’est la plus belle fête de l’année !',
    opens: 'deux terrains offerts et les stands de la fête',
    unlock: atLevel(32),
    stages: [
      { text: 'Monter les manèges', items: { bread: 60, fries: 30, sunflowerOil: 20 }, nuts: 5000, xp: 5000, reward: { parcels: 2 } },
      { text: 'Le stand de barbe à papa', items: { sugar: 120, lollipop: 40, candyApple: 40 }, nuts: 5000, xp: 6000, reward: { decor: { cottonCandyStand: 1 }, land: 1 } },
      { text: 'Le chamboule-tout', items: { feltSheep: 30, woolRug: 20, feather: 150 }, nuts: 5000, xp: 6500, reward: { decor: { tinCanAlley: 1 }, parcels: 2 } },
      { text: 'La pêche aux canards', items: { egg: 250, feather: 100, truffle: 100, honey: 80 }, nuts: 5000, xp: 7000, reward: { decor: { duckFishing: 1 }, parcels: 2 } },
      { text: 'La grande parade', items: { cushion: 10, scarf: 20, goatMilkSoap: 30, chocolate: 40 }, nuts: 10000, xp: 8000, reward: { land: 1, parcels: 3 } },
    ],
  },
  {
    id: 'chandeleur', who: 'pivoine', name: 'La Chandeleur',
    intro: 'C’est bientôt la Chandeleur ! Je veux faire sauter des crêpes pour tout le village. Tu m’aides ?',
    done: 'Tout le village a mangé des crêpes, même Gaston en a fait sauter une ! Merci, ma belle.',
    opens: 'le stand de crêpes, des boosters et des colis',
    unlock: atLevel(25), season: { from: '01-20', to: '02-15' },
    stages: [
      { text: 'Les crêpes du goûter', items: { crepe: 40, milk: 80 }, nuts: 3000, xp: 2500, reward: { boosters: { fertilizer: 5 } } },
      { text: 'Les confitures', items: { strawberryJam: 25, cherryJam: 15, honey: 50 }, nuts: 3000, xp: 3000, reward: { parcels: 2 } },
      { text: 'Les crêpes garnies', items: { jamCrepe: 25, honeyCrepe: 25, egg: 200 }, nuts: 5000, xp: 3500, reward: { decor: { crepeStand: 1 }, parcels: 2, boosters: { hourglass: 4 } } },
      { text: 'La crêpe géante', items: { flour: 150, butter: 40, crepe: 60, truffleGalette: 15 }, nuts: 8000, xp: 4500, reward: { parcels: 3, boosters: { wateringCan: 2 } } },
    ],
  },
  {
    id: 'station', who: 'gaston', name: 'La gare du village',
    intro: 'Un petit train pourrait s’arrêter au village… Il faut d’abord une gare ! Avec moi, les colis arriveraient plus vite.',
    done: 'Tchou-tchou ! Le petit train s’arrête à ta ferme : remplis ses wagons, il paie bien et laisse toujours un colis.',
    opens: 'deux terrains offerts et le petit train, avec ses trois wagons à remplir',
    unlock: atLevel(37),
    stages: [
      { text: 'Poser les rails', items: { thread: 60, woolRug: 30, bread: 100 }, nuts: 10000, xp: 7000, reward: { land: 1 } },
      { text: 'La salle d’attente', items: { cushion: 15, alpacaHat: 25, hotChocolate: 40 }, nuts: 10000, xp: 8000, reward: { parcels: 3 } },
      { text: 'Le buffet de la gare', items: { fries: 80, lemonade: 60, honeyRocher: 30 }, nuts: 10000, xp: 9000, reward: { decor: { stationClock: 1 }, parcels: 2 } },
      { text: 'La tenue du chef de gare', items: { alpacaPoncho: 12, sweater: 15, featherHat: 20 }, nuts: 15000, xp: 10000, reward: { parcels: 3, boosters: { hourglass: 6 } } },
      { text: 'Le premier train', items: { feather: 300, goatMilk: 300, truffle: 120, honey: 60 }, nuts: 20000, xp: 12000, reward: { land: 1, parcels: 4 } },
    ],
  },
  {
    id: 'easter', who: 'capucine', name: 'La chasse aux œufs',
    intro: 'Pour Pâques, je voudrais cacher des œufs dans tout le village pour les enfants. Il en faut beaucoup… vraiment beaucoup !',
    done: 'Les enfants ont trouvé tous les œufs ! Et regarde qui s’est caché dans ton panier…',
    opens: 'le Lapin de Pâques, des décos de Pâques et des colis',
    unlock: atLevel(20), season: { from: '03-15', to: '04-19' },
    stages: [
      { text: 'Peindre les œufs', items: { egg: 250, lollipop: 30 }, nuts: 3000, xp: 4000, reward: { decor: { giantEgg: 1 } } },
      { text: 'Les paniers', items: { woolRug: 15, feltSheep: 25, yarn: 30 }, nuts: 3000, xp: 5000, reward: { decor: { easterBasket: 2 }, parcels: 2 } },
      { text: 'Le goûter des enfants', items: { carrotPie: 40, strawberryCake: 15, honeyCandy: 40, egg: 150 }, nuts: 5000, xp: 6000, reward: { parcels: 3 } },
      { text: 'La grande chasse', items: { egg: 300, feather: 150, honey: 80, meringue: 40 }, nuts: 5000, xp: 7000, reward: { decor: { chocolateBunny: 1 }, breeds: ['easterBunny'], parcels: 3 } },
    ],
  },
  {
    id: 'castle', who: 'hortense', name: 'Le vieux château',
    intro: 'Le château de ma famille dort depuis cent ans. J’aimerais tant y redonner un bal… Voudrais-tu m’aider à le réveiller ?',
    done: 'Le bal était merveilleux ! Les paons blancs du château ont choisi de vivre chez toi, et mes artisans t’offrent le style Royal.',
    opens: 'un terrain offert, le Paon blanc et le style de bâtiment Royal',
    unlock: atLevel(42),
    stages: [
      { text: 'Débroussailler la cour', items: { tortilla: 80, fries: 100, popcorn: 60 }, nuts: 15000, xp: 10000, reward: { parcels: 3 } },
      { text: 'Les tapisseries', items: { fabric: 25, alpacaPoncho: 15, woolRug: 40 }, nuts: 15000, xp: 12000, reward: { decor: { banners: 4 }, parcels: 2 } },
      { text: 'Les cuisines du château', items: { truffleMash: 40, lemonTart: 25, chocolateBun: 40, goatCheese: 60 }, nuts: 15000, xp: 13000, reward: { land: 1, parcels: 3 } },
      { text: 'La salle de bal', items: { roseWater: 40, lavenderPerfume: 30, honeyCandle: 40, donkeyMilkSoap: 40 }, nuts: 20000, xp: 14000, reward: { decor: { castleTurret: 1 }, parcels: 3 } },
      { text: 'Le grand bal', items: { eclair: 40, donkeyCream: 20, strawberryCake: 40, layerCake: 15 }, nuts: 30000, xp: 16000, reward: { styles: ['royal'], breeds: ['whitePeacock'], parcels: 5 } },
    ],
  },
  {
    id: 'contest', who: 'marthe', name: 'Le concours de la plus belle ferme',
    intro: 'Le grand concours du canton revient cette année ! Le jury va venir chez toi… Montrons-leur ce que ta ferme sait faire !',
    done: 'Premier prix ! La plus belle ferme du canton, c’est la tienne. Voilà ta Coupe d’or, tu la mérites tellement !',
    opens: 'un terrain offert et la Coupe d’or',
    unlock: atLevel(48),
    stages: [
      { text: 'Les plus beaux légumes', items: { pumpkin: 150, watermelon: 120, potato: 300, rose: 120 }, nuts: 20000, xp: 15000, reward: { parcels: 3 } },
      { text: 'Les plus belles bêtes', items: { alpacaWool: 150, donkeyMilk: 150, peacockFeather: 80, angora: 120 }, nuts: 20000, xp: 16000, reward: { parcels: 3 } },
      { text: 'Le buffet du jury', items: { peachTart: 40, macarons: 30, hotChocolate: 60, truffleGalette: 40 }, nuts: 25000, xp: 17000, reward: { land: 1, parcels: 3 } },
      { text: 'Les cadeaux du jury', items: { teddyBear: 12, kite: 20, peacockFan: 15, flowerPerfume: 20 }, nuts: 30000, xp: 18000, reward: { parcels: 4 } },
      { text: 'La remise des prix', items: { ballGown: 6, croquembouche: 10, donkeyCream: 30, plushie: 10 }, nuts: 40000, xp: 20000, reward: { decor: { goldenCup: 1 }, parcels: 6 } },
    ],
  },
];

export function project(id: ProjectId): Project {
  return PROJECTS.find((p) => p.id === id)!;
}

/** Whether a project may open on this day; always, unless it has a season. */
export function inSeason(p: Project, now: number): boolean {
  if (!p.season) return true;
  const d = new Date(now);
  const day = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const { from, to } = p.season;
  return from <= to ? day >= from && day <= to : day >= from || day <= to;
}
