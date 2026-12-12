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
