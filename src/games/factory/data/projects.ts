import type { ItemId } from './items';
import { MACHINES, MACHINE_IDS, type MachineId } from './machines';
import { ROOM_IDS, roomName, roomSizes, type RoomId } from './rooms';

// The projects: what makes the ship grow. Each is paid with items given from the hold, in as many times as needed,
// then with credits. They are long on purpose: the big ones ask for about a day of a room given over to them.
// Ids are stored in the save: never renamed nor reused. Numbers are set with tools/factory-sim.mjs.

export type Unlock =
  | { kind: 'machine'; machine: MachineId }
  /** New recipes for machines already known (their ids live in data/machines.ts). */
  | { kind: 'recipes' }
  /** An alternative recipe for an item already known. */
  | { kind: 'plan' }
  /** A stop of the voyage: what it opens names it among its needs. */
  | { kind: 'stop' }
  | { kind: 'splitter' }
  /** The crossing (the id dates from when it came with the splitter). */
  | { kind: 'junctions' }
  | { kind: 'room'; room: RoomId }
  /** The room gets one size bigger: a column on the right, a row at the bottom. */
  | { kind: 'grow'; room: RoomId; size: number }
  | { kind: 'reactor'; power: number }
  | { kind: 'hold'; minutes: number }
  | { kind: 'speed'; machine: MachineId; level: number };

export interface Project {
  id: string;
  name: string;
  /** What it brings, in a few words. */
  about: string;
  /** Projects to finish first. */
  needs: string[];
  credits: number;
  items: Partial<Record<ItemId, number>>;
  unlock: Unlock;
  /** A stop of the voyage: a sentence of its story. */
  story?: string;
  /** Told once it is done: what changes. */
  rule?: string;
  /** The title of the window once it is done, when the kind of project does not make it. */
  news?: string;
}

/** Power of the reactor before any project. */
export const START_POWER = 10;
/** Minutes of one line's production the hold keeps of each item before any project. */
export const START_HOLD_MINUTES = 120;

export const PROJECTS: Project[] = [
  // The first three are those of the guide: a minute or two each.
  { id: 'press', name: 'Presse', about: 'Lingots de ferrite → plaques.', needs: [], credits: 10, items: { ferriteIngot: 20 }, unlock: { kind: 'machine', machine: 'press' } },
  { id: 'splitter', name: 'Répartiteur', about: 'Partager une ligne entre plusieurs machines.', needs: ['press'], credits: 120, items: { ferriteIngot: 200, plate: 40 }, unlock: { kind: 'splitter' } },
  { id: 'room:long', name: 'Salle longue', about: 'Une nouvelle salle à aménager.', needs: ['press'], credits: 250, items: { ferriteIngot: 400, plate: 60 }, unlock: { kind: 'room', room: 'long' } },
  { id: 'cuprine', name: 'Cuprine', news: 'Nouveau minerai : la cuprine !', about: 'Un deuxième minerai, et ses lingots.', needs: ['reactor:1'], credits: 40, items: { plate: 10 }, unlock: { kind: 'recipes' } },
  { id: 'hold4', name: 'Soute : 4 h', about: 'Elle garde 4 h de production.', needs: ['press'], credits: 800, items: { ferriteIngot: 1500, plate: 400 }, unlock: { kind: 'hold', minutes: 240 } },
  { id: 'drawer', name: 'Tréfileuse', about: 'Lingots de cuprine → fils.', needs: ['cuprine'], credits: 700, items: { cuprineIngot: 800 }, unlock: { kind: 'machine', machine: 'drawer' } },
  { id: 'junctions', name: 'Croisement', about: 'Croiser deux lignes sans les mêler.', needs: ['drawer', 'splitter'], credits: 500, items: { wire: 600, plate: 200 }, unlock: { kind: 'junctions' } },
  { id: 'assembler', name: 'Assembleuse', about: 'Plaques et fils → circuits.', needs: ['drawer', 'reactor:2'], credits: 2500, items: { plate: 1200, wire: 2500 }, unlock: { kind: 'machine', machine: 'assembler' } },
  { id: 'room:ell', name: 'Salle en L', about: 'Une nouvelle salle à aménager.', needs: ['assembler'], credits: 2500, items: { circuit: 150, plate: 800, wire: 800 }, unlock: { kind: 'room', room: 'ell' } },
  { id: 'hold7', name: 'Soute : 7 h', about: 'Elle garde 7 h de production.', needs: ['hold4', 'assembler'], credits: 6000, items: { circuit: 600, ferriteIngot: 8000 }, unlock: { kind: 'hold', minutes: 420 } },
  { id: 'rods', name: 'Tiges', news: 'Nouvelle recette : les tiges !', about: 'La tréfileuse fait aussi des tiges.', needs: ['room:ell'], credits: 8000, items: { plate: 4000, wire: 5000 }, unlock: { kind: 'recipes' } },
  { id: 'motor', name: 'Moteur', news: 'Nouvelle recette : le moteur !', about: 'L’assembleuse fait aussi des moteurs.', needs: ['rods'], credits: 15_000, items: { circuit: 1500, rod: 6000 }, unlock: { kind: 'recipes' } },
  { id: 'room:tee', name: 'Salle en T', about: 'Une nouvelle salle à aménager.', needs: ['motor'], credits: 12_000, items: { motor: 400, circuit: 1000, plate: 3000 }, unlock: { kind: 'room', room: 'tee' } },
  {
    id: 'trip:comet', name: 'Escale : la comète', about: 'De la glace, et des cartouches froides.', needs: ['motor'], credits: 10_000, items: { motor: 300, circuit: 1000 }, unlock: { kind: 'stop' },
    story: 'Une comète passe tout près. Ses glaces refroidiront nos machines.',
    rule: 'La glace fond après 8 cases de tapis et ne se range pas en soute : utilise-la près de la foreuse qui la mine. Au-delà de 8 cases, le tapis devient rouge.',
  },
  { id: 'hold9', name: 'Soute : 9 h', about: 'Elle garde une nuit de production.', needs: ['hold7', 'reactor:8'], credits: 20_000, items: { circuit: 3000, wire: 15_000 }, unlock: { kind: 'hold', minutes: 540 } },
  { id: 'room:wide', name: 'Salle large', about: 'Une nouvelle salle à aménager.', needs: ['room:tee', 'trip:comet'], credits: 30_000, items: { motor: 1200, coldCell: 600 }, unlock: { kind: 'room', room: 'wide' } },
  {
    id: 'trip:market', name: 'Escale : la station marchande', about: 'Des plans de recettes, et une salle en U.', needs: ['trip:comet', 'reactor:9'], credits: 40_000, items: { coldCell: 2500, plate: 10_000 },
    unlock: { kind: 'stop' }, story: 'Une station marchande nous ouvre ses ateliers : on y fabrique autrement.', rule: 'Ses plans sont dans Projets, Découvertes : chacun donne une autre recette à une machine.',
  },
  { id: 'alt:thin', name: 'Plan : plaque fine', about: 'Presse : moins de lingots par plaque, mais plus lente.', needs: ['trip:market'], credits: 15_000, items: { plate: 3000 }, unlock: { kind: 'plan' } },
  { id: 'alt:coil', name: 'Plan : fil en bobine', about: 'Tréfileuse : 3 fils par lingot, mais plus lente.', needs: ['trip:market'], credits: 15_000, items: { wire: 8000 }, unlock: { kind: 'plan' } },
  { id: 'alt:cold', name: 'Plan : fonte froide', about: 'Fonderie : minerai et glace donnent 3 lingots.', needs: ['trip:market'], credits: 20_000, items: { coldCell: 500, ferriteIngot: 5000 }, unlock: { kind: 'plan' } },
  { id: 'alt:rods', name: 'Plan : circuit à tiges', about: 'Assembleuse : des circuits sans plaque, plus lents.', needs: ['trip:market'], credits: 25_000, items: { rod: 6000, circuit: 1000 }, unlock: { kind: 'plan' } },
  { id: 'room:u', name: 'Salle en U', about: 'Une nouvelle salle à aménager.', needs: ['trip:market'], credits: 40_000, items: { coldCell: 1500, motor: 2000 }, unlock: { kind: 'room', room: 'u' } },
  {
    id: 'trip:storm', name: 'Escale : l’orage', about: 'La voltite, et le stabilisateur.', needs: ['trip:market'], credits: 70_000, items: { coldCell: 5000, motor: 3000 }, unlock: { kind: 'stop' },
    story: 'Des éclairs entourent une petite lune. Son minerai, la voltite, supporte mal ses voisins.',
    rule: 'La voltite s’arrête dès qu’un tapis voisin porte autre chose : donne-lui un couloir à elle. Un trait rouge montre le coupable.',
  },
  { id: 'battery', name: 'Batterie', news: 'Nouvelle recette : la batterie !', about: 'L’assembleuse fait des batteries.', needs: ['trip:storm'], credits: 60_000, items: { crystal: 5000, coldCell: 3000 }, unlock: { kind: 'recipes' } },
  { id: 'room:cross', name: 'Salle en croix', about: 'Une nouvelle salle à aménager.', needs: ['room:wide', 'reactor:12', 'battery'], credits: 80_000, items: { battery: 800, motor: 3000 }, unlock: { kind: 'room', room: 'cross' } },
  { id: 'hold11', name: 'Soute : 11 h', about: 'Elle garde 11 h de production.', needs: ['hold9', 'room:wide'], credits: 100_000, items: { motor: 5000, plate: 40_000 }, unlock: { kind: 'hold', minutes: 660 } },
  { id: 'processor', name: 'Processeur', news: 'Nouvelle recette : le processeur !', about: 'L’assembleuse fait des processeurs.', needs: ['battery'], credits: 60_000, items: { circuit: 6000, coldCell: 3000 }, unlock: { kind: 'recipes' } },
  {
    id: 'trip:lighthouse', name: 'Escale : le phare', about: 'Les propulseurs, et une salle anneau.', needs: ['processor', 'room:cross'], credits: 150_000, items: { processor: 1500, battery: 2000 }, unlock: { kind: 'stop' },
    story: 'Un vieux phare garde la route. Sa gardienne nous apprend à bâtir des propulseurs.', rule: 'L’assembleuse fait des propulseurs : un moteur, une batterie et un processeur.',
  },
  { id: 'room:ring', name: 'Salle anneau', about: 'Une nouvelle salle. Le bord du trou compte comme un bord du vaisseau.', needs: ['trip:lighthouse'], credits: 200_000, items: { processor: 2000, battery: 3000 }, unlock: { kind: 'room', room: 'ring' } },
  {
    id: 'trip:gate', name: 'Escale : la Porte', about: 'Le bout de la route connue.', needs: ['room:ring', 'reactor:17'], credits: 400_000, items: { thruster: 2000, battery: 4000 }, unlock: { kind: 'stop' },
    story: 'La Porte s’ouvre. Au-delà, des étoiles qu’aucune carte ne montre.', rule: 'La suite du voyage arrive bientôt.',
  },
];

/**
 * The reactor, step by step: power for the machines of the whole ship. Rooms bring none, so a new room may wait for
 * it: room and power are two goals of their own. Each step asks for the one before and for a stage of the game.
 */
const REACTOR: { power: number; needs: string; credits: number; items: Partial<Record<ItemId, number>> }[] = [
  { power: 16, needs: 'press', credits: 30, items: { plate: 5 } },
  { power: 24, needs: 'room:long', credits: 350, items: { plate: 250, ferriteIngot: 400 } },
  { power: 32, needs: 'cuprine', credits: 800, items: { cuprineIngot: 600, plate: 400 } },
  { power: 40, needs: 'junctions', credits: 1800, items: { wire: 1500, plate: 600 } },
  { power: 50, needs: 'assembler', credits: 4000, items: { circuit: 250, plate: 1500 } },
  { power: 60, needs: 'room:ell', credits: 8000, items: { circuit: 800, wire: 3000 } },
  { power: 72, needs: 'rods', credits: 12_000, items: { circuit: 1500, rod: 3000 } },
  { power: 85, needs: 'motor', credits: 20_000, items: { motor: 500, circuit: 2000 } },
  { power: 100, needs: 'room:tee', credits: 30_000, items: { motor: 1200, plate: 6000 } },
  { power: 115, needs: 'trip:comet', credits: 40_000, items: { coldCell: 1000, motor: 1500 } },
  { power: 130, needs: 'trip:market', credits: 55_000, items: { coldCell: 2500, circuit: 5000 } },
  { power: 150, needs: 'trip:storm', credits: 75_000, items: { crystal: 2500, motor: 3000 } },
  { power: 170, needs: 'battery', credits: 100_000, items: { battery: 1200, coldCell: 4000 } },
  { power: 190, needs: 'processor', credits: 130_000, items: { processor: 800, battery: 2000 } },
  { power: 215, needs: 'room:cross', credits: 170_000, items: { processor: 1500, battery: 3000 } },
  { power: 240, needs: 'trip:lighthouse', credits: 230_000, items: { thruster: 250, processor: 2500 } },
  { power: 265, needs: 'room:ring', credits: 300_000, items: { thruster: 700, battery: 5000 } },
  { power: 290, needs: 'reactor:17', credits: 400_000, items: { thruster: 1500, processor: 4000 } },
];

REACTOR.forEach((step, i) => {
  const level = i + 1;
  const before = i === 0 ? START_POWER : REACTOR[i - 1].power;
  PROJECTS.push({
    id: `reactor:${level}`,
    name: `Réacteur : ${step.power} ⚡`,
    about: `+${step.power - before} ⚡ pour les machines de tout le vaisseau.`,
    needs: [...new Set([step.needs, ...(level > 1 ? [`reactor:${level - 1}`] : [])])],
    credits: step.credits,
    items: step.items,
    unlock: { kind: 'reactor', power: step.power },
  });
});

/** Speed of a kind of machine: each level makes it SPEED_STEP / BASE_WORK faster (+10 %), up to SPEED_LEVELS. */
export const SPEED_LEVELS = 10;
/** What the first level asks for; each next one asks SPEED_GROWTH times more credits, ITEM_GROWTH times more items (the hold keeps only so much). */
const SPEED_FIRST: Record<MachineId, { needs: string; credits: number; items: Partial<Record<ItemId, number>> }> = {
  drill: { needs: 'press', credits: 800, items: { ferriteIngot: 2000 } },
  smelter: { needs: 'press', credits: 1200, items: { plate: 1000 } },
  press: { needs: 'drawer', credits: 3000, items: { wire: 3000 } },
  drawer: { needs: 'assembler', credits: 8000, items: { circuit: 800 } },
  assembler: { needs: 'motor', credits: 30_000, items: { motor: 1600 } },
  stabilizer: { needs: 'battery', credits: 40_000, items: { crystal: 3000 } },
};
const SPEED_GROWTH = 2;
const ITEM_GROWTH = 1.5;

function round(value: number): number {
  const unit = 10 ** Math.max(1, Math.floor(Math.log10(value)) - 1);
  return Math.round(value / unit) * unit;
}

for (const machine of MACHINE_IDS) {
  const first = SPEED_FIRST[machine];
  for (let level = 1; level <= SPEED_LEVELS; level++) {
    const scale = SPEED_GROWTH ** (level - 1);
    const itemScale = ITEM_GROWTH ** (level - 1);
    PROJECTS.push({
      id: `speed:${machine}:${level}`,
      name: `${MACHINES[machine].name} : +${level * 10} %`,
      about: 'Plus rapide, dans toutes les salles.',
      needs: [level === 1 ? first.needs : `speed:${machine}:${level - 1}`],
      credits: round(first.credits * scale),
      items: Object.fromEntries(Object.entries(first.items).map(([item, count]) => [item, round(count * itemScale)])),
      unlock: { kind: 'speed', machine, level },
    });
  }
}

/** What the first growth of each room asks for; each next one asks GROW_GROWTH times more. */
const GROW_FIRST: Record<RoomId, { needs: string; credits: number; items: Partial<Record<ItemId, number>> }> = {
  square: { needs: 'cuprine', credits: 600, items: { plate: 300 } },
  long: { needs: 'junctions', credits: 1500, items: { wire: 1200, plate: 400 } },
  ell: { needs: 'room:ell', credits: 5000, items: { circuit: 400, plate: 1500 } },
  tee: { needs: 'room:tee', credits: 15_000, items: { motor: 300, circuit: 1000 } },
  wide: { needs: 'room:wide', credits: 40_000, items: { motor: 1000, coldCell: 1500 } },
  cross: { needs: 'room:cross', credits: 100_000, items: { motor: 3000, battery: 1500 } },
  u: { needs: 'room:u', credits: 30_000, items: { coldCell: 1500, motor: 1000 } },
  ring: { needs: 'room:ring', credits: 300_000, items: { thruster: 300, processor: 2000 } },
};
const GROW_GROWTH = 2;

for (const room of ROOM_IDS) {
  const first = GROW_FIRST[room];
  for (let size = 1; size <= roomSizes(room); size++) {
    const scale = GROW_GROWTH ** (size - 1);
    PROJECTS.push({
      id: `grow:${room}:${size}`,
      name: `${roomName(room)} : agrandir`,
      about: 'Une colonne et une rangée de plus.',
      needs: [...new Set([size === 1 ? first.needs : `grow:${room}:${size - 1}`, `room:${room}`])].filter((id) => id !== 'room:square'),
      credits: round(first.credits * scale),
      items: Object.fromEntries(Object.entries(first.items).map(([item, count]) => [item, round(count * scale)])),
      unlock: { kind: 'grow', room, size },
    });
  }
}

export const PROJECT_BY_ID = new Map(PROJECTS.map((project) => [project.id, project]));

/** The project that opens a room, if any is planned yet. */
export function roomProject(room: RoomId): Project | null {
  return PROJECT_BY_ID.get(`room:${room}`) ?? null;
}
