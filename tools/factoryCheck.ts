// Exits with code 1 when a rule of the factory is broken.

import { mulberry32 } from '../src/random';
import { ITEM_IDS } from '../src/games/factory/data/items';
import { MACHINES, RECIPE_IDS, RECIPES, STEPS_PER_SECOND } from '../src/games/factory/data/machines';
import { ROOM_IDS, roomAt } from '../src/games/factory/data/rooms';
import { beltsOf, extendPath, singleBelt, startPath } from '../src/games/factory/logic/beltPath';
import { History } from '../src/games/factory/logic/history';
import { facingFloor, isFloor, isMachine, leadsTo, meltingPieces, nextId, powerUsed, refusal, sizeOf, touchesHull, withPieces, withoutPieces, type Cell, type Direction, type Piece, type PieceType } from '../src/games/factory/logic/layout';
import { CatchUp, STEP_MS, playSteps, stepsDue } from '../src/games/factory/logic/offline';
import {
  askable, canDeliver, canFinish, canMake, capacityOf, completeTiers, contractCredits, deliver, finishProject, giveTo, grantProject, machinePrice, newFactory, projectState, reactorPower, replaceContract,
  shipPowerUsed, speedLevels, splitterUnlocked, crossingUnlocked, type FactoryState,
} from '../src/games/factory/logic/progress';
import { ShipSimulation } from '../src/games/factory/logic/ship';
import { roomState } from '../src/games/factory/logic/roomState';
import { PROJECTS, PROJECT_BY_ID } from '../src/games/factory/data/projects';
import { FIRST_CONTRACTS, TIERS } from '../src/games/factory/data/progress';
import { advanceGuide, firstChain, guideStep, pressAtWork, seeHold } from '../src/games/factory/logic/guide';
import { cruiseRates } from '../src/games/factory/logic/cruise';
import { RoomSimulation, noItems, type ItemCounts } from '../src/games/factory/logic/simulation';
import { readFactory } from '../src/games/factory/factorySave';

// The square room grown twice (8 x 8): the layouts below were drawn for it.
const room = roomAt('square', 2);
let failures = 0;
function check(name: string, passed: boolean, detail = ''): void {
  if (!passed) failures++;
  console.log(`${passed ? 'ok   ' : 'ÉCHEC'} ${name}${detail ? ` (${detail})` : ''}`);
}

const NO_SPEED = { drill: 0, smelter: 0, press: 0, drawer: 0, assembler: 0, stabilizer: 0 };

/** Marks a project done with every project it needs, as a player would have. */
function doneUpTo(state: FactoryState, ...ids: string[]): FactoryState {
  const add = (id: string): void => {
    if (state.done.includes(id)) return;
    const project = PROJECT_BY_ID.get(id)!;
    project.needs.forEach(add);
    grantProject(state, project, 0);
  };
  ids.forEach(add);
  return state;
}

/** The square room grown twice (8 x 8), as the layouts of these checks need. */
function grownSquare(state: FactoryState): FactoryState {
  for (const id of ['grow:square:1', 'grow:square:2']) if (!state.done.includes(id)) state.done.push(id);
  state.rooms[0].size = 2;
  return state;
}

function newRoom(hold: ItemCounts = noItems(), capacity = 1e9): RoomSimulation {
  const capacities = noItems();
  for (const item of ITEM_IDS) capacities[item] = capacity;
  return new RoomSimulation(hold, capacities, NO_SPEED);
}

/** As text, whatever the order the keys were written in. */
function sorted(value: unknown): string {
  return JSON.stringify(value, (_, part) => (part && typeof part === 'object' && !Array.isArray(part) ? Object.fromEntries(Object.entries(part).sort(([a], [b]) => (a < b ? -1 : 1))) : part));
}

function steps(simulation: RoomSimulation, count: number): void {
  for (let i = 0; i < count; i++) simulation.step();
}

/** Traces a line through these cells, as the finger would. */
function trace(pieces: Piece[], cells: Cell[], startDir: Direction | null = null): Piece[] {
  let path = startPath(cells[0], startDir);
  for (const cell of cells.slice(1)) path = extendPath(room, pieces, path, cell);
  return withPieces(pieces, beltsOf(pieces, path));
}

/** Nothing lost, nothing out of thin air. */
function isConserved(simulation: RoomSimulation): boolean {
  const inRoom = simulation.itemsInRoom();
  return ITEM_IDS.every((item) => simulation.hold[item] >= 0 && simulation.made[item] - simulation.used[item] === simulation.hold[item] + inRoom[item]);
}

const drill: Piece = { id: 1, type: 'drill', x: 0, y: 0, dir: 1, recipe: 'drillFerrite' };
const smelter: Piece = { id: 2, type: 'smelter', x: 4, y: 0, dir: 2, recipe: 'smeltFerrite' };
const store: Piece = { id: 3, type: 'hatchOut', x: 5, y: 7, dir: 1 };

// A whole chain, traced by hand: 15 ore a minute, 15 ingots a minute.
let chain = trace([drill, smelter, store], [{ x: 2, y: 0 }, { x: 4, y: 0 }], 1);
chain = trace(chain, [{ x: 5, y: 2 }, { x: 5, y: 7 }], 2);
{
  const simulation = newRoom();
  simulation.setPieces(chain);
  steps(simulation, 4 * 60);
  const before = simulation.hold.ferriteIngot;
  steps(simulation, 4 * 600);
  const rate = (simulation.hold.ferriteIngot - before) / 10;
  check('chaîne foreuse, fonderie, sas : 15 lingots par minute', rate === 15, `${rate}`);
  check('chaîne : objets conservés', isConserved(simulation));
}

// Without the way out, everything stops and says why.
{
  const simulation = newRoom();
  simulation.setPieces(chain.filter((piece) => piece.type !== 'hatchOut'));
  steps(simulation, 4 * 600);
  const made = simulation.made.ferrite;
  check('sortie bouchée : la fonderie est bloquée', simulation.statusOf(smelter)?.kind === 'blocked');
  check('sortie bouchée : la foreuse est bloquée', simulation.statusOf(drill)?.kind === 'blocked');
  steps(simulation, 4 * 600);
  check('sortie bouchée : plus rien n’est extrait', simulation.made.ferrite === made);
  check('sortie bouchée : objets conservés', isConserved(simulation));
}
{
  const simulation = newRoom();
  simulation.setPieces([smelter]);
  steps(simulation, 10);
  const status = simulation.statusOf(smelter);
  check('fonderie seule : en attente de minerai', status?.kind === 'waiting' && status.missing === 'ferrite');
}

// Two full lines that meet share the way out evenly.
{
  const simulation = newRoom();
  let pieces: Piece[] = [
    { id: 1, type: 'hatchIn', x: 0, y: 3, dir: 1, item: 'ferrite' },
    { id: 2, type: 'hatchIn', x: 7, y: 3, dir: 3, item: 'ferriteIngot' },
    { id: 3, type: 'hatchOut', x: 3, y: 7, dir: 1 },
  ];
  pieces = trace(pieces, [{ x: 3, y: 3 }, { x: 3, y: 7 }]);
  pieces = trace(pieces, [{ x: 1, y: 3 }, { x: 3, y: 3 }], 1);
  pieces = trace(pieces, [{ x: 6, y: 3 }, { x: 3, y: 3 }], 3);
  simulation.hold.ferrite = simulation.made.ferrite = 100000;
  simulation.hold.ferriteIngot = simulation.made.ferriteIngot = 100000;
  simulation.setPieces(pieces);
  const passed = noItems();
  const exit = pieces.find((piece) => piece.type === 'belt' && piece.x === 3 && piece.y === 6)!;
  for (let i = 0; i < 4 * 600; i++) {
    simulation.step();
    const [carried] = simulation.carriedBy(exit.id);
    if (carried && carried.progress === 0) passed[carried.item]++;
  }
  check('deux lignes qui se rejoignent passent à tour de rôle', Math.abs(passed.ferrite - passed.ferriteIngot) <= 1, `${passed.ferrite} et ${passed.ferriteIngot}`);
  check('un tapis plein transporte 60 objets par minute', passed.ferrite + passed.ferriteIngot >= 590, `${(passed.ferrite + passed.ferriteIngot) / 10}`);
}

// The finger's line: bends, coming back, obstacles, joining.
{
  const bend = beltsOf([], extendPath(room, [], startPath({ x: 1, y: 1 }, null), { x: 4, y: 3 }));
  check('un geste rapide en diagonale donne un seul virage', bend.length === 6 && bend.filter((belt, i) => i > 0 && belt.dir !== bend[i - 1].dir).length === 1);
  let path = startPath({ x: 0, y: 4 }, null);
  for (const x of [1, 2, 3, 4, 3, 2]) path = extendPath(room, [], path, { x, y: 4 });
  check('revenir en arrière raccourcit la ligne', path.cells.length === 3);
  const wall: Piece[] = [{ id: 1, type: 'smelter', x: 3, y: 3, dir: 1, recipe: 'smeltFerrite' }];
  const around = extendPath(room, wall, startPath({ x: 1, y: 3 }, null), { x: 6, y: 3 });
  check('la ligne contourne une machine', around.cells.length > 6 && around.end === null);
  const into = extendPath(room, wall, startPath({ x: 1, y: 3 }, null), { x: 3, y: 3 });
  const lastBelt = beltsOf(wall, into).at(-1)!;
  check('la ligne entre dans la machine visée', into.end !== null && lastBelt.x === 2 && lastBelt.dir === 1);
  const down = trace([], [{ x: 4, y: 0 }, { x: 4, y: 7 }]);
  const joined = trace(down, [{ x: 1, y: 4 }, { x: 4, y: 4 }]);
  check('finir sur un tapis le rejoint sans le détourner', joined.find((piece) => piece.x === 4 && piece.y === 4)!.dir === 2);
}

// One belt alone, and the sides of a machine.
{
  const oven: Piece = { id: 1, type: 'smelter', x: 3, y: 3, dir: 1, recipe: 'smeltFerrite' };
  check('un tapis seul continue ce qui arrive', singleBelt(room, [oven], { x: 5, y: 3 }, null).dir === 1);
  check('un tapis seul mène à la machine voisine', singleBelt(room, [oven], { x: 3, y: 2 }, null).dir === 2);
  check('un tapis seul sans voisin va à droite', singleBelt(room, [], { x: 3, y: 2 }, null).dir === 1);
  const fromFront = extendPath(room, [oven], startPath({ x: 7, y: 4 }, null), { x: 4, y: 4 });
  const last = beltsOf([oven], fromFront).at(-1)!;
  check('la ligne n’entre jamais par le côté de la sortie', fromFront.end !== null && last.dir !== 3);
  const simulation = newRoom();
  simulation.hold.ferrite = simulation.made.ferrite = 50;
  simulation.setPieces([oven, { id: 2, type: 'hatchIn', x: 7, y: 4, dir: 3, item: 'ferrite' }, { id: 3, type: 'belt', x: 6, y: 4, dir: 3 }, { id: 4, type: 'belt', x: 5, y: 4, dir: 3 }]);
  steps(simulation, 200);
  check('le côté de la sortie ne prend rien', simulation.made.ferriteIngot === 0 && isConserved(simulation));
}

// Random builders: whatever is done, no item is lost, the layout stays legal and undo gives back the same layout.
{
  let conserved = true;
  let legal = true;
  let undone = true;
  let same = true;
  for (let seed = 1; seed <= 200; seed++) {
    const random = mulberry32(seed);
    const pick = (count: number): number => Math.floor(random() * count);
    const cell = (): Cell => ({ x: pick(room.width), y: pick(room.height) });
    const simulation = newRoom();
    const twin = newRoom();
    const history = new History();
    let pieces: Piece[] = [];
    for (let turn = 0; turn < 60; turn++) {
      const before = pieces;
      const action = pick(5);
      if (action <= 1) pieces = trace(pieces, Array.from({ length: 2 + pick(3) }, cell).filter((at, i) => i > 0 || pieces.every((piece) => piece.type === 'belt' || !(at.x >= piece.x - 1 && at.x <= piece.x + 1 && at.y >= piece.y - 1 && at.y <= piece.y + 1))));
      else if (action === 2) {
        const type = (['drill', 'smelter', 'press', 'drawer', 'assembler', 'hatchIn', 'hatchOut', 'splitter', 'crossing'] as PieceType[])[pick(9)];
        const recipes = RECIPE_IDS.filter((id) => RECIPES[id].machine === type);
        const piece = facingFloor(room, { id: nextId(pieces), type, ...cell(), dir: pick(4) as Direction, ...(isMachine(type) ? { recipe: recipes[pick(recipes.length)] } : {}), ...(type === 'hatchIn' ? { item: ITEM_IDS[pick(ITEM_IDS.length)] } : {}) });
        if (refusal(room, pieces, [piece]) === null) pieces = withPieces(pieces, [piece]);
      } else if (action === 3 && pieces.length > 0) {
        const piece = { ...pieces[pick(pieces.length)], ...cell() };
        if (refusal(room, withoutPieces(pieces, new Set([piece.id])), [piece]) === null) pieces = withPieces(pieces, [piece]);
      } else if (pieces.length > 0) pieces = withoutPieces(pieces, new Set([pieces[pick(pieces.length)].id]));
      if (pieces !== before) {
        history.remember(before);
        const after = pieces;
        undone &&= history.undo(after) === before && history.redo(before) === after;
      }
      simulation.setPieces(pieces);
      twin.setPieces(pieces);
      // Some stock to feed the machines, counted as made.
      if (turn === 5) for (const sim of [simulation, twin]) for (const item of ITEM_IDS) { sim.hold[item] += 200; sim.made[item] += 200; }
      const count = pick(200);
      steps(simulation, count);
      // The twin plays the same time in small slices, as the live game does.
      for (let left = count; left > 0; left -= 7) steps(twin, Math.min(7, left));
      conserved &&= isConserved(simulation);
      same &&= JSON.stringify([simulation.hold, simulation.itemsInRoom()]) === JSON.stringify([twin.hold, twin.itemsInRoom()]);
      const taken = new Set<string>();
      for (const piece of pieces) {
        const size = sizeOf(piece.type);
        for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
          const key = `${piece.x + x},${piece.y + y}`;
          legal &&= isFloor(room, { x: piece.x + x, y: piece.y + y }) && !taken.has(key);
          taken.add(key);
        }
        if (piece.type === 'drill' || piece.type === 'hatchIn' || piece.type === 'hatchOut') legal &&= touchesHull(room, piece);
      }
      legal &&= new Set(pieces.map((piece) => piece.id)).size === pieces.length;
    }
  }
  check('200 parties au hasard : aucun objet perdu ni créé', conserved);
  check('200 parties au hasard : agencements toujours valides', legal);
  check('200 parties au hasard : annuler et rétablir', undone);
  check('200 parties au hasard : même résultat d’un coup ou par tranches', same);
}

// Splitter and crossing.
{
  const simulation = newRoom();
  simulation.hold.wire = simulation.made.wire = 10_000;
  const pieces: Piece[] = [
    { id: 1, type: 'hatchIn', x: 0, y: 3, dir: 1, item: 'wire' }, { id: 2, type: 'belt', x: 1, y: 3, dir: 1 }, { id: 3, type: 'splitter', x: 2, y: 3, dir: 1 },
    { id: 4, type: 'belt', x: 3, y: 3, dir: 1 }, { id: 5, type: 'belt', x: 2, y: 2, dir: 0 }, { id: 6, type: 'belt', x: 2, y: 4, dir: 2 },
  ];
  // Three dead ends, then three open ones: each exit gets its share.
  simulation.setPieces([...pieces, { id: 7, type: 'belt', x: 2, y: 1, dir: 0 }, { id: 8, type: 'hatchOut', x: 2, y: 0, dir: 0 }]);
  steps(simulation, 400);
  check('répartiteur : deux sorties bouchées, tout passe par la troisième', simulation.stored.wire <= 0 && simulation.carriedBy(4).length === 1 && simulation.carriedBy(6).length === 1 && isConserved(simulation));
  let open = trace([...pieces.slice(0, 3), { id: 7, type: 'hatchOut', x: 7, y: 3, dir: 1 }, { id: 8, type: 'hatchOut', x: 2, y: 0, dir: 0 }, { id: 9, type: 'hatchOut', x: 2, y: 7, dir: 0 }], [{ x: 3, y: 3 }, { x: 7, y: 3 }], 1);
  open = trace(open, [{ x: 2, y: 2 }, { x: 2, y: 0 }], 0);
  open = trace(open, [{ x: 2, y: 4 }, { x: 2, y: 7 }], 2);
  const shared = newRoom();
  shared.hold.wire = shared.made.wire = 10_000;
  shared.setPieces(open);
  const ways = [[3, 3], [2, 2], [2, 4]].map(([x, y]) => open.find((piece) => piece.x === x && piece.y === y)!.id);
  const shares = [0, 0, 0];
  for (let i = 0; i < 2400; i++) {
    shared.step();
    ways.forEach((id, way) => { if (shared.carriedBy(id)[0]?.progress === 0) shares[way]++; });
  }
  check('répartiteur : trois parts égales', Math.max(...shares) - Math.min(...shares) <= 1 && isConserved(shared), shares.join(', '));
}
{
  const simulation = newRoom();
  simulation.hold.plate = simulation.made.plate = 5000;
  simulation.hold.wire = simulation.made.wire = 5000;
  let pieces: Piece[] = [
    { id: 1, type: 'hatchIn', x: 0, y: 3, dir: 1, item: 'plate' }, { id: 2, type: 'hatchOut', x: 7, y: 3, dir: 1 },
    { id: 3, type: 'hatchIn', x: 4, y: 0, dir: 2, item: 'wire' },
  ];
  pieces = trace(pieces, [{ x: 1, y: 3 }, { x: 7, y: 3 }], 1);
  pieces = trace(pieces, [{ x: 4, y: 1 }, { x: 4, y: 2 }, { x: 4, y: 3 }, { x: 4, y: 4 }, { x: 4, y: 7 }], 2);
  check('tracer par-dessus un tapis pose un croisement', pieces.find((piece) => piece.x === 4 && piece.y === 3)?.type === 'crossing');
  simulation.setPieces(pieces);
  steps(simulation, 2000);
  const [last] = simulation.carriedBy(pieces.find((piece) => piece.x === 4 && piece.y === 7)!.id);
  check('croisement : les deux lignes ne se mélangent pas', last?.item === 'wire' && simulation.stored.plate > -20 && simulation.hold.wire > 4980 && isConserved(simulation));
}

// The whole circuit chain fits in the first room, within the second stage of the reactor, and completes its tier.
const circuits: Piece[] = [
  { id: 1, type: 'drill', x: 0, y: 0, dir: 1, recipe: 'drillFerrite' }, { id: 2, type: 'belt', x: 2, y: 0, dir: 1 },
  { id: 3, type: 'smelter', x: 3, y: 0, dir: 1, recipe: 'smeltFerrite' }, { id: 4, type: 'belt', x: 5, y: 0, dir: 1 },
  { id: 5, type: 'press', x: 6, y: 0, dir: 2, recipe: 'pressPlate' }, { id: 6, type: 'belt', x: 7, y: 2, dir: 3 }, { id: 7, type: 'belt', x: 6, y: 2, dir: 3 },
  { id: 8, type: 'drill', x: 0, y: 5, dir: 1, recipe: 'drillCuprine' }, { id: 9, type: 'belt', x: 2, y: 5, dir: 1 },
  { id: 10, type: 'smelter', x: 3, y: 5, dir: 1, recipe: 'smeltCuprine' }, { id: 11, type: 'belt', x: 5, y: 5, dir: 1 },
  { id: 12, type: 'drawer', x: 6, y: 5, dir: 0, recipe: 'drawWire' }, { id: 13, type: 'belt', x: 6, y: 4, dir: 0 }, { id: 14, type: 'belt', x: 6, y: 3, dir: 3 },
  { id: 15, type: 'assembler', x: 4, y: 2, dir: 3, recipe: 'assembleCircuit' },
  { id: 16, type: 'belt', x: 3, y: 3, dir: 3 }, { id: 17, type: 'belt', x: 2, y: 3, dir: 3 }, { id: 18, type: 'belt', x: 1, y: 3, dir: 3 }, { id: 19, type: 'hatchOut', x: 0, y: 3, dir: 3 },
];
{
  const simulation = newRoom();
  simulation.setPieces(circuits);
  steps(simulation, 4 * 300);
  const before = simulation.stored.circuit;
  steps(simulation, 4 * 600);
  const rate = (simulation.stored.circuit - before) / 10;
  check('chaîne de circuits complète : 7,5 par minute', rate === 7.5, `${rate}, ${powerUsed(circuits)} d'énergie`);
  check('elle tient dans le réacteur au deuxième palier', powerUsed(circuits) <= 22);
  const state = doneUpTo(newFactory(0), 'assembler');
  check('elle valide son palier', completeTiers(state, { ...noItems(), circuit: 7 }, 1).some((tier) => tier.id === 'circuit'));
  check('puiser dans la soute ne valide rien', completeTiers(newFactory(0), { ...noItems(), ferriteIngot: 15, plate: -1 }, 1).length === 0);
}

// So does the motor chain, the last tier of this step.
{
  const motors: Piece[] = [
    { id: 1, type: 'drill', x: 0, y: 0, dir: 1, recipe: 'drillFerrite' }, { id: 2, type: 'belt', x: 2, y: 0, dir: 1 }, { id: 3, type: 'smelter', x: 3, y: 0, dir: 1, recipe: 'smeltFerrite' },
    { id: 4, type: 'belt', x: 5, y: 0, dir: 1 }, { id: 5, type: 'drawer', x: 6, y: 0, dir: 2, recipe: 'drawRod' }, { id: 6, type: 'belt', x: 7, y: 2, dir: 3 }, { id: 7, type: 'belt', x: 6, y: 2, dir: 3 },
    { id: 8, type: 'drill', x: 0, y: 6, dir: 1, recipe: 'drillCuprine' }, { id: 9, type: 'belt', x: 2, y: 6, dir: 1 }, { id: 10, type: 'smelter', x: 3, y: 6, dir: 1, recipe: 'smeltCuprine' },
    { id: 11, type: 'splitter', x: 5, y: 6, dir: 1 }, { id: 12, type: 'drawer', x: 6, y: 6, dir: 0, recipe: 'drawWire' }, { id: 13, type: 'drawer', x: 4, y: 4, dir: 0, recipe: 'drawWire' },
    { id: 14, type: 'belt', x: 6, y: 5, dir: 0 }, { id: 15, type: 'belt', x: 6, y: 4, dir: 0 }, { id: 16, type: 'belt', x: 6, y: 3, dir: 3 }, { id: 17, type: 'assembler', x: 4, y: 2, dir: 3, recipe: 'assembleMotor' },
    { id: 18, type: 'belt', x: 3, y: 3, dir: 3 }, { id: 19, type: 'belt', x: 2, y: 3, dir: 3 }, { id: 20, type: 'belt', x: 1, y: 3, dir: 3 }, { id: 21, type: 'hatchOut', x: 0, y: 3, dir: 3 },
  ];
  const simulation = newRoom();
  simulation.setPieces(motors);
  steps(simulation, 4 * 300);
  const before = simulation.stored.motor;
  steps(simulation, 4 * 600);
  const rate = (simulation.stored.motor - before) / 10;
  check('chaîne de moteurs complète : au moins 7 par minute', rate >= 7 && isConserved(simulation), `${rate}, ${powerUsed(motors)} d'énergie`);
}

// Away: the same result as in play, the cap, the clock, the hold that fills up.
function ship(now: number): { state: FactoryState; simulation: ShipSimulation } {
  const state = newFactory(now);
  grownSquare(doneUpTo(state, 'assembler', 'hold9'));
  state.rooms[0].pieces = circuits;
  return { state, simulation: new ShipSimulation(state) };
}

/** Nothing lost, nothing out of thin air, in the whole ship. */
function isShipConserved(state: FactoryState, simulation: ShipSimulation): boolean {
  const made = simulation.made();
  const used = simulation.used();
  const inRooms = simulation.itemsInRooms();
  return ITEM_IDS.every((item) => state.hold[item] >= 0 && made[item] - used[item] === state.hold[item] + inRooms[item]);
}
{
  const HOUR = 3_600_000;
  const live = ship(0);
  const away = ship(0);
  // Live: a frame every 16 ms or so for twenty minutes. Away: saved and read again half way, then all at once.
  const random = mulberry32(7);
  for (let now = 0; now < HOUR / 3; now += 10 + random() * 14) playSteps(live.state, live.simulation, stepsDue(live.state, now));
  playSteps(live.state, live.simulation, stepsDue(live.state, HOUR / 3));
  playSteps(away.state, away.simulation, stepsDue(away.state, HOUR / 7));
  away.simulation.keep();
  const loaded = readFactory(JSON.parse(JSON.stringify(away.state)), HOUR / 3);
  if ('problem' in loaded) throw new Error('unreadable');
  const back = new ShipSimulation(loaded.state);
  playSteps(loaded.state, back, stepsDue(loaded.state, HOUR / 3));
  const picture = (state: FactoryState, simulation: ShipSimulation): string => { simulation.keep(); return sorted([state.hold, state.playedUntil, state.rooms]); };
  check('20 min en jeu ou fermé, avec une sauvegarde au milieu : même résultat', picture(live.state, live.simulation) === picture(loaded.state, back));

  const long = ship(0);
  check('absence de 3 jours : 10 h jouées', stepsDue(long.state, 72 * HOUR) === (10 * HOUR) / STEP_MS);
  const start = performance.now();
  playSteps(long.state, long.simulation, (10 * HOUR) / STEP_MS);
  console.log(`      10 h calculées en ${Math.round(performance.now() - start)} ms sur ce PC`);
  check('10 h : la soute se remplit sans déborder, rien ne se perd', long.state.hold.circuit > 0 && ITEM_IDS.every((item) => long.state.hold[item] <= capacityOf(long.state)[item]) && isShipConserved(long.state, long.simulation), `${long.state.hold.circuit} circuits sur ${capacityOf(long.state).circuit}`);
  const clock = ship(5 * HOUR);
  check('horloge reculée : rien de joué, et ça repart', stepsDue(clock.state, HOUR) === 0 && stepsDue(clock.state, HOUR + 1000) === STEPS_PER_SECOND);
}

// The save: broken blocks lose only what is broken.
{
  const { state, simulation } = ship(1000);
  for (let i = 0; i < 500; i++) simulation.step();
  simulation.keep();
  state.credits = 1234;
  const copy = (): Record<string, any> => JSON.parse(JSON.stringify(state));
  const read = (raw: unknown): FactoryState | null => { const loaded = readFactory(raw, 1000); return 'state' in loaded ? loaded.state : null; };
  check('sauvegarde relue à l’identique', sorted(read(copy())) === sorted(state));
  check('version plus récente : refusée sans être touchée', JSON.stringify(readFactory({ ...copy(), version: 99 }, 0)) === '{"problem":"newer"}');
  const broken = copy();
  broken.credits = 'beaucoup';
  broken.rooms[0].pieces[4].type = 'raygun';
  broken.rooms[0].pieces.push({ id: 90, type: 'belt', x: 0, y: 0, dir: 1 }, { id: 91, type: 'belt', x: 40, y: 0, dir: 1 }, null);
  broken.rooms[0].contents[0] = { id: 3, slots: 'x', inputs: { gold: 5, ferrite: -4 }, ready: 1e9, stepsLeft: null };
  broken.contracts[1] = { id: 2, items: { gold: 3 } };
  const repaired = read(broken);
  check('sauvegarde abîmée : seul l’illisible est perdu', repaired !== null && repaired.credits === 0 && repaired.rooms[0].pieces.length === circuits.length - 1 && repaired.contracts.length === 3 && repaired.done.length === state.done.length);
}

// Contracts: the first one can always be made, whatever is owned; exchanging pays nothing by itself.
{
  let feasible = true;
  let sane = true;
  for (let seed = 1; seed <= 300; seed++) {
    const random = mulberry32(seed);
    const state = newFactory(0);
    doneUpTo(state, ...['press', 'cuprine', 'drawer', 'assembler', 'room:long', 'motor', 'hold11'].slice(0, seed % 8));
    // Machines unlocked but not all owned: some were sold off in the player's head.
    if (seed % 2) for (const id of ['press', 'drawer', 'assembler'] as const) if (random() < 0.5) state.owned[id] = 0;
    for (let i = 0; i < 40; i++) {
      replaceContract(state, state.contracts[Math.floor(random() * 3)].id, random);
      replaceContract(state, state.contracts[0].id, random);
      feasible &&= (Object.keys(state.contracts[0].items) as (keyof ItemCounts)[]).every((item) => canMake(state, item));
      sane &&= state.credits === 0 && state.contracts.every((contract) => (Object.entries(contract.items) as [keyof ItemCounts, number][]).every(([item, count]) => count > 0 && count <= capacityOf(state)[item]));
    }
  }
  check('le premier contrat est toujours faisable', feasible);
  check('aucun contrat ne dépasse la soute', sane);
  const state = newFactory(0);
  state.hold.ferriteIngot = 1000;
  let coins = 0;
  for (let i = 0; i < 40; i++) coins += deliver(state, state.contracts.find((contract) => canDeliver(state, contract))?.id ?? 0, 0, '2026-12-29', mulberry32(i))?.coins ?? 0;
  check('pièces du site : 40 par jour au plus', coins <= 40, `${coins}`);
  const works = doneUpTo(newFactory(0), 'press');
  const reactor = PROJECT_BY_ID.get('reactor:1')!;
  works.credits = reactor.credits;
  works.hold.plate = reactor.items.plate! - 2;
  giveTo(works, reactor);
  works.hold.plate = 200;
  giveTo(works, reactor);
  check('réacteur payé en plusieurs fois, sans rien prendre de trop', works.hold.plate === 198 && finishProject(works, reactor, 1) && works.credits === 0 && reactorPower(works) === 16);
  const roomy = doneUpTo(newFactory(0), 'press', 'room:long');
  check('une salle neuve n’apporte pas d’énergie : c’est le réacteur', reactorPower(roomy) === 10);
}

// Several rooms on one hold: one makes ingots, the other takes them in to press plates.
function twoRooms(now: number): { state: FactoryState; simulation: ShipSimulation } {
  const state = newFactory(now);
  grownSquare(doneUpTo(state, 'press', 'room:long'));
  state.rooms[0].pieces = chain;
  state.rooms[1].pieces = ([
    { id: 1, type: 'hatchIn', x: 0, y: 0, dir: 1, item: 'ferriteIngot' }, { id: 3, type: 'press', x: 1, y: 0, dir: 1, recipe: 'pressPlate' },
    { id: 5, type: 'hatchOut', x: 3, y: 0, dir: 1 },
  ]);
  return { state, simulation: new ShipSimulation(state) };
}
{
  const { state, simulation } = twoRooms(0);
  check('salle longue : pièces bien posées', refusal(roomAt('long', 0), [], state.rooms[1].pieces) === null);
  for (let i = 0; i < 4 * 300; i++) simulation.step();
  const before = state.hold.plate;
  for (let i = 0; i < 4 * 600; i++) simulation.step();
  const rate = (state.hold.plate - before) / 10;
  check('deux salles, une soute : les lingots de l’une deviennent les plaques de l’autre', rate === 7.5, `${rate} plaques par minute`);
  check('deux salles : objets conservés dans tout le vaisseau', isShipConserved(state, simulation));
  check('deux salles : le réacteur compte les machines des deux', shipPowerUsed(state) === 2 + 3 + 3);

  const HOUR = 3_600_000;
  const live = twoRooms(0);
  const away = twoRooms(0);
  const random = mulberry32(11);
  for (let now = 0; now < HOUR / 6; now += 10 + random() * 14) playSteps(live.state, live.simulation, stepsDue(live.state, now));
  playSteps(live.state, live.simulation, stepsDue(live.state, HOUR / 6));
  playSteps(away.state, away.simulation, stepsDue(away.state, HOUR / 13));
  away.simulation.keep();
  const loaded = readFactory(JSON.parse(JSON.stringify(away.state)), HOUR / 6);
  if ('problem' in loaded) throw new Error('unreadable');
  const back = new ShipSimulation(loaded.state);
  playSteps(loaded.state, back, stepsDue(loaded.state, HOUR / 6));
  live.simulation.keep();
  back.keep();
  check('deux salles, en jeu ou fermé avec une sauvegarde au milieu : même résultat', sorted([live.state.hold, live.state.rooms]) === sorted([loaded.state.hold, loaded.state.rooms]));
  check('deux salles : sauvegarde relue à l’identique', sorted(loaded.state.rooms.map((room) => room.id)) === sorted(['square', 'long']));
}

// A long absence caught up quickly: within a few items of playing every step, items all accounted for.
{
  const HOUR = 3_600_000;
  const exact = twoRooms(0);
  const fast = twoRooms(0);
  playSteps(exact.state, exact.simulation, stepsDue(exact.state, 10 * HOUR));
  const run = new CatchUp(fast.state, fast.simulation, stepsDue(fast.state, 10 * HOUR));
  let played = 0;
  while (!run.done) {
    run.advance(100);
    played += 100;
  }
  const close = ITEM_IDS.every((item) => Math.abs(exact.state.hold[item] - fast.state.hold[item]) <= Math.max(5, exact.state.hold[item] * 0.01));
  check('absence rapide : presque le même résultat que pas à pas', close, ITEM_IDS.filter((item) => exact.state.hold[item] || fast.state.hold[item]).map((item) => `${item} ${exact.state.hold[item]} / ${fast.state.hold[item]}`).join(', '));
  check('absence rapide : objets conservés', isShipConserved(fast.state, fast.simulation));
  check('absence rapide : jusqu’au même moment', fast.state.playedUntil === exact.state.playedUntil);
  console.log(`      deux salles, 10 h : ${Math.round(played / (10 * 3600 * 4) * 100)} % des pas joués un par un`);

  // Every room full of circuits, the hold filling up during the night.
  const many = (): { state: FactoryState; simulation: ShipSimulation } => {
    const state = newFactory(0);
    doneUpTo(state, 'assembler', 'hold9', ...ROOM_IDS.slice(1).map((id) => `room:${id}`));
    for (const owned of state.rooms) owned.pieces = circuits;
    return { state, simulation: new ShipSimulation(state) };
  };
  const slow = many();
  let start = performance.now();
  playSteps(slow.state, slow.simulation, stepsDue(slow.state, 10 * HOUR));
  const slowMs = performance.now() - start;
  const quick = many();
  start = performance.now();
  const all = new CatchUp(quick.state, quick.simulation, stepsDue(quick.state, 10 * HOUR));
  while (!all.done) all.advance(100);
  const quickMs = performance.now() - start;
  const near = ITEM_IDS.every((item) => Math.abs(slow.state.hold[item] - quick.state.hold[item]) <= Math.max(5, slow.state.hold[item] * 0.01));
  check(`${ROOM_IDS.length} salles pleines : presque le même résultat`, near && isShipConserved(quick.state, quick.simulation), ITEM_IDS.filter((item) => slow.state.hold[item]).map((item) => `${item} ${slow.state.hold[item]} / ${quick.state.hold[item]}`).join(', '));
  console.log(`      ${ROOM_IDS.length} salles pleines, 10 h : ${Math.round(slowMs)} ms pas à pas, ${Math.round(quickMs)} ms en rapide, sur ce PC`);
}

// Opening a room: once its project is open, paid in several times, once.
{
  const room = PROJECT_BY_ID.get('room:ell')!;
  const state = newFactory(0);
  state.hold.plate = 50_000;
  state.hold.wire = 50_000;
  state.hold.circuit = 50_000;
  check('salle en L : rien à donner avant les projets qu’elle attend', projectState(state, room) === 'later' && giveTo(state, room) === 0 && state.hold.plate === 50_000);
  doneUpTo(state, ...room.needs);
  state.hold.plate = 300;
  giveTo(state, room);
  state.hold.plate = room.items.plate! - 300 + 1100;
  giveTo(state, room);
  check('salle en L : donnée en plusieurs fois, sans rien prendre de trop', state.hold.plate === 1100 && state.hold.wire === 50_000 - room.items.wire!);
  check('salle en L : il faut aussi les crédits', !canFinish(state, room));
  state.credits = room.credits;
  check('salle en L : ouverte une seule fois', finishProject(state, room, 5) && state.rooms.filter((owned) => owned.id === 'ell').length === 1 && state.rooms.at(-1)?.id === 'ell' && state.credits === 0 && !finishProject(state, room, 6));
}

// A room that grows: the pieces against the edge that moved follow it, a belt fills the gap, the chain still works.
{
  const state = newFactory(0);
  doneUpTo(state, 'room:long', 'junctions');
  const long = state.rooms[1];
  long.pieces = [
    { id: 1, type: 'drill', x: 2, y: 2, dir: 3, recipe: 'drillFerrite' }, { id: 2, type: 'belt', x: 1, y: 3, dir: 2 }, { id: 3, type: 'belt', x: 1, y: 4, dir: 2 },
    { id: 4, type: 'belt', x: 1, y: 5, dir: 2 }, { id: 6, type: 'hatchOut', x: 1, y: 6, dir: 2 },
  ];
  check('agrandir : salle de départ bien posée', refusal(roomAt('long', 0), [], long.pieces) === null);
  const power = reactorPower(state);
  const grow = PROJECT_BY_ID.get('grow:long:1')!;
  state.credits = grow.credits;
  for (const [item, count] of Object.entries(grow.items)) state.hold[item as keyof ItemCounts] = count;
  giveTo(state, grow);
  const granted = finishProject(state, grow, 1);
  const grown = roomAt('long', 1);
  check('agrandir : une colonne et une rangée, sans énergie de plus', long.size === 1 && grown.width === 5 && grown.height === 8 && reactorPower(state) === power);
  check('agrandir : foreuse et quai suivent le bord, sans rien laisser mal posé', granted?.moved === 2 && granted.removed === 0 && refusal(grown, [], long.pieces) === null, JSON.stringify(long.pieces));
  const simulation = new ShipSimulation(state);
  for (let i = 0; i < 4 * 120; i++) simulation.step();
  check('agrandir : la chaîne tourne encore', state.hold.ferrite > 20, `${state.hold.ferrite} minerais`);
  const saved = readFactory(JSON.parse(JSON.stringify(state)), 0);
  check('agrandir : la taille est relue avec la sauvegarde', 'state' in saved && saved.state.rooms[1].size === 1 && saved.state.rooms[1].pieces.length === long.pieces.length);
}

// A machine unlocked comes with one, and that one is not counted in the price of the next.
{
  const state = newFactory(0);
  const press = PROJECT_BY_ID.get('press')!;
  const price = MACHINES.press.price;
  state.hold.ferriteIngot = 10_000;
  state.credits = press.credits;
  giveTo(state, press);
  check('presse débloquée : une offerte, la suivante au prix de base', finishProject(state, press, 1) && state.owned.press === 1 && machinePrice(state, 'press') === price);
}

// The road of projects: every one can be reached, and what it asks for can be made by then.
{
  const reachable = new Set<string>();
  let grew = true;
  while (grew) {
    grew = false;
    for (const project of PROJECTS) if (!reachable.has(project.id) && project.needs.every((id) => reachable.has(id))) { reachable.add(project.id); grew = true; }
  }
  check('chaque projet peut être atteint', reachable.size === PROJECTS.length, `${reachable.size} sur ${PROJECTS.length}`);
  const makeable = PROJECTS.every((project) => {
    const state = newFactory(0);
    doneUpTo(state, ...project.needs);
    const known = new Set(askable(state));
    return (Object.keys(project.items) as (keyof ItemCounts)[]).every((item) => known.has(item));
  });
  check('ce qu’un projet demande se fabrique déjà quand il s’ouvre', makeable);
}

// Speed: each level is 10 % more, through the whole room, without losing anything.
{
  const state = doneUpTo(newFactory(0), 'speed:press:10');
  check('vitesse : niveau 10 de la presse', speedLevels(state).press === 10);
  const pressing: Piece[] = [
    { id: 1, type: 'hatchIn', x: 0, y: 3, dir: 1, item: 'ferriteIngot' }, { id: 2, type: 'belt', x: 1, y: 3, dir: 1 },
    { id: 3, type: 'press', x: 2, y: 3, dir: 1, recipe: 'pressPlate' }, { id: 4, type: 'belt', x: 4, y: 3, dir: 1 }, { id: 5, type: 'belt', x: 5, y: 3, dir: 1 },
    { id: 6, type: 'belt', x: 6, y: 3, dir: 1 }, { id: 7, type: 'hatchOut', x: 7, y: 3, dir: 1 },
  ];
  const measure = (speed: number): number => {
    const hold = { ...noItems(), ferriteIngot: 1e6 };
    const capacities = noItems();
    for (const item of ITEM_IDS) capacities[item] = 1e9;
    const simulation = new RoomSimulation(hold, capacities, { ...NO_SPEED, press: speed });
    simulation.setPieces(pressing);
    for (let i = 0; i < 4 * 120; i++) simulation.step();
    const before = hold.plate;
    for (let i = 0; i < 4 * 600; i++) simulation.step();
    return (hold.plate - before) / 10;
  };
  const slow = measure(0);
  const fast = measure(10);
  check('vitesse : la presse fait 7,5 plaques par minute, puis 15 au niveau 10', slow === 7.5 && fast === 15, `${slow} puis ${fast}`);
}

// The plan of the ship says how each room is doing.
{
  const simulation = newRoom();
  check('état : salle vide', roomState([], simulation, null).health === 'empty');
  simulation.setPieces(chain);
  for (let i = 0; i < 4 * 60; i++) simulation.step();
  check('état : chaîne qui tourne', roomState(chain, simulation, { ...noItems(), ferriteIngot: 15 }).health === 'ok');
  const starved = newRoom();
  const waiting: Piece[] = [{ id: 1, type: 'hatchIn', x: 0, y: 3, dir: 1, item: 'ferrite' }, { id: 2, type: 'smelter', x: 1, y: 3, dir: 1, recipe: 'smeltFerrite' }, { id: 3, type: 'hatchOut', x: 3, y: 3, dir: 1 }];
  starved.setPieces(waiting);
  for (let i = 0; i < 40; i++) starved.step();
  const said = roomState(waiting, starved, noItems());
  check('état : quai d’arrivée sans rien en soute', said.health === 'warn' && said.text.includes('minerais de ferrite'), said.text);
  const steady = cruiseRates(chain, capacityOf(newFactory(0)), speedLevels(newFactory(0)));
  check('débit de croisière : la chaîne donne 15 lingots par minute, tout de suite', steady.ferriteIngot === 15, `${steady.ferriteIngot}`);
  const full = newRoom(noItems(), 0);
  full.setPieces(chain);
  for (let i = 0; i < 4 * 60; i++) full.step();
  check('état : soute pleine', roomState(chain, full, noItems()).health === 'bad');
}

// Ten rooms away for ten hours: the measure of what the phone will have to do.
{
  const hold = noItems();
  const capacities = noItems();
  for (const item of ITEM_IDS) capacities[item] = 1e9;
  const rooms = Array.from({ length: 10 }, () => {
    const simulation = new RoomSimulation(hold, capacities, NO_SPEED);
    simulation.setPieces(circuits);
    return simulation;
  });
  const start = performance.now();
  for (let i = 0; i < 10 * 3600 * 4; i++) for (const simulation of rooms) simulation.step();
  console.log(`      10 salles pleines, 10 h : ${Math.round(performance.now() - start)} ms sur ce PC`);
}

// A game of the first version: its room becomes the square one; its levels are not kept.
{
  const loaded = readFactory({ version: 1, credits: 70, xp: 900, pieces: circuits.slice(0, 3), contents: [{ id: 3, slots: [], inputs: { ferrite: 1 }, ready: 0, stepsLeft: 5 }], reactorGiven: { plate: 30 }, contracts: [], hold: { plate: 4 } }, 0);
  const state = 'state' in loaded ? loaded.state : null;
  check('partie de la version 1 reprise', state !== null && state.rooms.length === 1 && state.rooms[0].id === 'square' && state.rooms[0].pieces.length === 3
    && state.credits === 70 && state.hold.plate === 4 && state.rooms[0].contents[0]?.workLeft === 50);
}

// The first hints rely on it: joined means joined, through a crossing only straight on.
{
  const drill: Piece = { id: 1, type: 'drill', x: 0, y: 0, dir: 1, recipe: 'drillFerrite' };
  const smelter: Piece = { id: 2, type: 'smelter', x: 4, y: 0, dir: 1, recipe: 'smeltFerrite' };
  const belt: Piece = { id: 3, type: 'belt', x: 2, y: 0, dir: 1 };
  const crossing: Piece = { id: 4, type: 'crossing', x: 3, y: 0, dir: 1 };
  const joined = (pieces: Piece[]): boolean => leadsTo(pieces, drill, 'smelter');
  check('indices : foreuse et fonderie reliées ou non', !joined([drill, smelter]) && !joined([drill, smelter, belt]) && joined([drill, smelter, belt, crossing])
    && !joined([drill, smelter, { ...belt, dir: 2 }, crossing]) && joined([drill, { ...smelter, x: 2 }]) && !leadsTo([drill, smelter, belt, crossing], drill, 'hatchOut'));
}

// Zone 2: ice melts after 8 cells of belt, voltite stops beside a belt carrying something else.
{
  const belts = (cells: [number, number, Direction][]): Piece[] => cells.map(([x, y, dir], i) => ({ id: 10 + i, type: 'belt', x, y, dir }));
  const iceLine = (length: number): { pieces: Piece[]; last: Piece } => {
    const cells: [number, number, Direction][] = [[2, 0, 1], [3, 0, 1], [4, 0, 1], [5, 0, 1], [6, 0, 1], [7, 0, 2], [7, 1, 2], [7, 2, 2], [7, 3, 2], [7, 4, 2]].slice(0, length) as [number, number, Direction][];
    const line = belts(cells);
    const end = line[line.length - 1];
    // The ice goes into an assembler that makes cold cells, plates brought from the hold beneath it.
    return { pieces: [{ id: 1, type: 'drill', x: 0, y: 0, dir: 1, recipe: 'drillIce' }, ...line, { id: 2, type: 'assembler', x: 6, y: end.y + 1, dir: 3, recipe: 'assembleColdCell' },
      { id: 3, type: 'hatchIn', x: 7, y: end.y + 3, dir: 0, item: 'plate' }], last: end };
  };
  const plates = (): ItemCounts => ({ ...noItems(), plate: 100 });
  const near = newRoom(plates());
  near.setPieces(iceLine(8).pieces);
  steps(near, 4 * 120);
  const far = newRoom(plates());
  const long = iceLine(9);
  far.setPieces(long.pieces);
  steps(far, 4 * 120);
  const keptIce = (simulation: RoomSimulation): boolean => simulation.made.ice - simulation.used.ice === simulation.itemsInRoom().ice;
  check('glace : arrive après 8 cases, fond à la 9e', near.made.coldCell >= 2 && far.made.coldCell === 0 && far.used.ice > 20 && keptIce(near) && keptIce(far),
    `${near.made.coldCell} cartouches près, ${far.used.ice} glaces fondues loin`);
  const docked = newRoom();
  const dock: Piece = { id: 2, type: 'hatchOut', x: 7, y: 3, dir: 2 };
  docked.setPieces([...iceLine(8).pieces.filter((piece) => piece.id === 1 || piece.type === 'belt'), dock]);
  steps(docked, 4 * 120);
  check('glace : le quai d’envoi la refuse', docked.stored.ice === 0 && docked.hold.ice === 0 && docked.fullItemAt(dock) === 'ice' && keptIce(docked));
  const melting = meltingPieces(long.pieces);
  check('glace : seul le 9e tapis est rouge', melting.size === 1 && melting.has(long.last.id) && meltingPieces(iceLine(8).pieces).size === 0);

  // Voltite along row 2, ferrite from the hold along row 1, right beside it.
  const voltite: Piece[] = [{ id: 1, type: 'drill', x: 0, y: 2, dir: 1, recipe: 'drillVoltite' },
    ...belts([[2, 2, 1], [3, 2, 1], [4, 2, 1], [5, 2, 1], [6, 2, 1], [7, 2, 2], [7, 3, 2], [7, 4, 2], [7, 5, 2], [7, 6, 2]]), { id: 2, type: 'hatchOut', x: 7, y: 7, dir: 2 }];
  const ferrite: Piece[] = [{ id: 3, type: 'hatchIn', x: 0, y: 1, dir: 1, item: 'ferrite' },
    ...belts([[1, 1, 1], [2, 1, 1], [3, 1, 1], [4, 1, 1], [5, 1, 1], [6, 1, 1], [7, 1, 0]]).map((piece) => ({ ...piece, id: piece.id + 50 })), { id: 4, type: 'hatchOut', x: 7, y: 0, dir: 0 }];
  const alone = newRoom();
  alone.setPieces(voltite);
  steps(alone, 4 * 120);
  const hold = noItems();
  hold.ferrite = 1000;
  const crowded = newRoom(hold);
  crowded.setPieces([...voltite, ...ferrite]);
  steps(crowded, 4 * 120);
  const stalls = crowded.stalls();
  check('voltite : passe seule, s’arrête près d’un tapis de ferrite', alone.stored.voltite > 20 && crowded.stored.voltite === 0 && crowded.hold.ferrite + crowded.itemsInRoom().ferrite === 1000 && crowded.made.voltite - crowded.used.voltite === crowded.hold.voltite + crowded.itemsInRoom().voltite,
    `${alone.stored.voltite} seule, ${crowded.stored.voltite} gênée`);
  check('voltite : le trait rouge mène au tapis voisin', stalls.length > 0 && stalls.every(({ piece, by }) => piece.type === 'belt' && by.y === 1 || (by.x === 7 && by.y === 1)));
}

// The stabilizer: 2 voltite, 1 crystal, 7.5 a minute.
{
  const simulation = newRoom();
  simulation.setPieces([{ id: 1, type: 'drill', x: 0, y: 0, dir: 1, recipe: 'drillVoltite' }, { id: 2, type: 'stabilizer', x: 2, y: 0, dir: 1, recipe: 'stabilizeCrystal' }, { id: 3, type: 'hatchOut', x: 4, y: 0, dir: 1 }]);
  steps(simulation, 4 * 60 * 4);
  check('stabilisateur : 7,5 cristaux par minute', simulation.stored.crystal >= 27 && simulation.stored.crystal <= 30 && isConserved(simulation), `${simulation.stored.crystal} en 4 min`);
}

// The ring room: the edge of its hole is hull.
{
  const ring = roomAt('ring', 0);
  const drillAt = (x: number, y: number): Piece => ({ id: 1, type: 'drill', x, y, dir: 3, recipe: 'drillFerrite' });
  check('salle anneau : foreuse contre le trou, pas au milieu du sol', refusal(ring, [], [drillAt(1, 3)]) === null && refusal(ring, [], [drillAt(1, 1)]) !== null
    && !isFloor(ring, { x: 4, y: 4 }) && refusal(ring, [], [{ id: 2, type: 'hatchOut', x: 5, y: 4, dir: 1 }]) === null);
}

// Where the ice is on its way is kept in the save.
{
  const loaded = readFactory({ version: 2, rooms: [{ id: 'square', pieces: [{ id: 1, type: 'belt', x: 3, y: 3, dir: 1 }], contents: [{ id: 1, slots: [{ item: 'ice', from: 1, progress: 2, cells: 5 }], inputs: {}, ready: 0, workLeft: 0, turn: 0, exitTurn: 0 }] }] }, 0);
  const slot = 'state' in loaded ? loaded.state.rooms[0].contents[0]?.slots[0] : null;
  check('sauvegarde : la glace garde sa distance', slot?.item === 'ice' && slot.cells === 5);
}

// The splitter once came with the crossing: a game that had both keeps both.
{
  const loaded = readFactory({ version: 2, done: ['press', 'cuprine', 'drawer', 'junctions'], rooms: [] }, 0);
  const state = 'state' in loaded ? loaded.state : null;
  check('ancienne sauvegarde : le croisement fait garde le répartiteur', state !== null && splitterUnlocked(state) && crossingUnlocked(state) && projectState(state, PROJECT_BY_ID.get('splitter')!) === 'done');
  const fresh = newFactory(0);
  grantProject(fresh, PROJECT_BY_ID.get('press')!, 0);
  check('répartiteur : à portée juste après la presse, sans le croisement', projectState(fresh, PROJECT_BY_ID.get('splitter')!) === 'open' && !crossingUnlocked(fresh));
}

// Every project asks only for what can be made once the projects it needs are done; every unlock names a project.
{
  const closure = (id: string, seen = new Set<string>()): Set<string> => {
    if (seen.has(id)) return seen;
    seen.add(id);
    for (const need of PROJECT_BY_ID.get(id)!.needs) closure(need, seen);
    return seen;
  };
  const asksTooSoon = PROJECTS.filter((project) => {
    const done = closure(project.id);
    done.delete(project.id);
    return Object.keys(project.items).some((item) => !RECIPE_IDS.some((id) => RECIPES[id].output === item && (!RECIPES[id].project || done.has(RECIPES[id].project!))));
  }).map((project) => project.id);
  const unknown = [...PROJECTS.flatMap((project) => project.needs), ...RECIPE_IDS.flatMap((id) => RECIPES[id].project ?? []), ...Object.values(MACHINES).flatMap((machine) => machine.project ?? [])]
    .filter((id) => !PROJECT_BY_ID.has(id));
  const tierless = TIERS.filter((tier) => !RECIPE_IDS.some((id) => RECIPES[id].output === tier.item)).map((tier) => tier.id);
  check('projets : rien demandé trop tôt, aucun nom inconnu', asksTooSoon.length === 0 && unknown.length === 0 && tierless.length === 0, [...asksTooSoon, ...unknown, ...tierless].join(', '));
}

// The guide of a new game: each step passed by the player's gesture, in the first room as it opens, paid by its contracts.
{
  const state = newFactory(0);
  const steps: (string | null)[] = [guideStep(state)];
  const next = (): void => {
    advanceGuide(state, 1);
    steps.push(guideStep(state));
  };
  const first: Piece[] = [
    { id: 1, type: 'drill', x: 0, y: 0, dir: 1, recipe: 'drillFerrite' }, { id: 2, type: 'belt', x: 2, y: 0, dir: 1 },
    { id: 3, type: 'smelter', x: 3, y: 0, dir: 1, recipe: 'smeltFerrite' }, { id: 4, type: 'hatchOut', x: 5, y: 0, dir: 1 },
  ];
  const press: Piece[] = [
    { id: 5, type: 'hatchIn', x: 0, y: 3, dir: 1, item: 'ferriteIngot' }, { id: 6, type: 'press', x: 1, y: 3, dir: 1, recipe: 'pressPlate' },
    { id: 7, type: 'belt', x: 3, y: 3, dir: 1 }, { id: 8, type: 'belt', x: 4, y: 3, dir: 1 }, { id: 9, type: 'hatchOut', x: 5, y: 3, dir: 1 },
  ];
  check('guide : tout tient dans la salle de départ', refusal(roomAt('square', 0), [], [...first, ...press]) === null && firstChain(first) && pressAtWork([...first, ...press]));
  state.rooms[0].pieces = first;
  next();
  state.hold.ferriteIngot = FIRST_CONTRACTS[0];
  const paid = deliver(state, state.contracts[0].id, 1, '2027-01-01', mulberry32(1))?.credits ?? 0;
  next();
  state.hold.ferriteIngot = 100;
  state.hold.plate = 100;
  const cost = ['press', 'reactor:1', 'cuprine'].reduce((sum, id) => sum + PROJECT_BY_ID.get(id)!.credits, 0);
  const pay = (id: string): void => {
    const project = PROJECT_BY_ID.get(id)!;
    giveTo(state, project);
    state.credits += 1000;
    finishProject(state, project, 1);
    state.credits -= 1000;
  };
  pay('press');
  const plates = state.contracts.find((contract) => contract.items.plate !== undefined);
  next();
  state.rooms[0].pieces = [...first, ...press];
  next();
  seeHold(state, 1);
  next();
  pay('reactor:1');
  next();
  pay('cuprine');
  const ended = advanceGuide(state, 1);
  steps.push(guideStep(state));
  check('guide : chaque étape à son tour, puis fini', steps.join() === 'build,contract,press,placePress,hold,reactor,cuprine,' && ended, steps.join());
  check('guide : ses contrats paient ses projets', plates !== undefined && paid + contractCredits(plates) >= cost, `${paid} + ${plates ? contractCredits(plates) : 0} pour ${cost}`);
  check('guide : rien pour une partie qui ne l’a pas eu', guideStep(({ ...newFactory(0), milestones: {} }) as FactoryState) === null);
}

console.log(failures === 0 ? '\nTout est bon.' : `\n${failures} échec(s).`);
process.exitCode = failures === 0 ? 0 : 1;
