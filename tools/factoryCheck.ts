// Exits with code 1 when a rule of the factory is broken.

import { mulberry32 } from '../src/random';
import { ITEM_IDS } from '../src/games/factory/data/items';
import { MACHINES, RECIPE_IDS, RECIPES, STEPS_PER_SECOND } from '../src/games/factory/data/machines';
import { FIRST_ROOM } from '../src/games/factory/data/rooms';
import { beltsOf, extendPath, singleBelt, startPath } from '../src/games/factory/logic/beltPath';
import { History } from '../src/games/factory/logic/history';
import { facingFloor, isFloor, isMachine, leadsTo, nextId, powerUsed, refusal, sizeOf, touchesHull, withPieces, withoutPieces, type Cell, type Direction, type Piece, type PieceType } from '../src/games/factory/logic/layout';
import { STEP_MS, playSteps, stepsDue } from '../src/games/factory/logic/offline';
import { canDeliver, canMake, capacityAt, completeTiers, deliver, giveToReactor, levelOf, newFactory, replaceContract, upgradeReactor, type FactoryState } from '../src/games/factory/logic/progress';
import { RoomSimulation, noItems, type ItemCounts } from '../src/games/factory/logic/simulation';
import { readFactory } from '../src/games/factory/factorySave';

const room = FIRST_ROOM;
let failures = 0;
function check(name: string, passed: boolean, detail = ''): void {
  if (!passed) failures++;
  console.log(`${passed ? 'ok   ' : 'ÉCHEC'} ${name}${detail ? ` (${detail})` : ''}`);
}

function newRoom(hold: ItemCounts = noItems(), capacity = 1e9): RoomSimulation {
  const capacities = noItems();
  for (const item of ITEM_IDS) capacities[item] = capacity;
  return new RoomSimulation(hold, capacities);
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
  const state = newFactory(0);
  state.xp = 5000;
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
function ship(now: number): { state: FactoryState; simulation: RoomSimulation } {
  const state = newFactory(now);
  state.xp = 5000;
  state.pieces = circuits;
  const simulation = new RoomSimulation(state.hold, capacityAt(levelOf(state)));
  simulation.restore(state.pieces, state.contents);
  return { state, simulation };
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
  away.state.contents = away.simulation.contents();
  const loaded = readFactory(JSON.parse(JSON.stringify(away.state)), HOUR / 3);
  if ('problem' in loaded) throw new Error('unreadable');
  const back = new RoomSimulation(loaded.state.hold, capacityAt(levelOf(loaded.state)));
  back.restore(loaded.state.pieces, loaded.state.contents);
  playSteps(loaded.state, back, stepsDue(loaded.state, HOUR / 3));
  const picture = (state: FactoryState, simulation: RoomSimulation): string => sorted([state.hold, state.playedUntil, simulation.contents()]);
  check('20 min en jeu ou fermé, avec une sauvegarde au milieu : même résultat', picture(live.state, live.simulation) === picture(loaded.state, back));

  const long = ship(0);
  check('absence de 3 jours : 10 h jouées', stepsDue(long.state, 72 * HOUR) === (10 * HOUR) / STEP_MS);
  const start = performance.now();
  playSteps(long.state, long.simulation, (10 * HOUR) / STEP_MS);
  console.log(`      10 h calculées en ${Math.round(performance.now() - start)} ms sur ce PC`);
  check('10 h : la soute se remplit sans déborder, rien ne se perd', long.state.hold.circuit > 0 && ITEM_IDS.every((item) => long.state.hold[item] <= capacityAt(4)[item]) && isConserved(long.simulation), `${long.state.hold.circuit} circuits sur ${capacityAt(4).circuit}`);
  const clock = ship(5 * HOUR);
  check('horloge reculée : rien de joué, et ça repart', stepsDue(clock.state, HOUR) === 0 && stepsDue(clock.state, HOUR + 1000) === STEPS_PER_SECOND);
}

// The save: broken blocks lose only what is broken.
{
  const { state, simulation } = ship(1000);
  steps(simulation, 500);
  state.contents = simulation.contents();
  state.credits = 1234;
  const copy = (): Record<string, any> => JSON.parse(JSON.stringify(state));
  const read = (raw: unknown): FactoryState | null => { const loaded = readFactory(raw, 1000); return 'state' in loaded ? loaded.state : null; };
  check('sauvegarde relue à l’identique', sorted(read(copy())) === sorted(state));
  check('version plus récente : refusée sans être touchée', JSON.stringify(readFactory({ ...copy(), version: 99 }, 0)) === '{"problem":"newer"}');
  const broken = copy();
  broken.credits = 'beaucoup';
  broken.pieces[4].type = 'raygun';
  broken.pieces.push({ id: 90, type: 'belt', x: 0, y: 0, dir: 1 }, { id: 91, type: 'belt', x: 40, y: 0, dir: 1 }, null);
  broken.contents[0] = { id: 3, slots: 'x', inputs: { gold: 5, ferrite: -4 }, ready: 1e9, stepsLeft: null };
  broken.contracts[1] = { id: 2, items: { gold: 3 } };
  const repaired = read(broken);
  check('sauvegarde abîmée : seul l’illisible est perdu', repaired !== null && repaired.credits === 0 && repaired.pieces.length === circuits.length - 1 && repaired.contracts.length === 3 && repaired.xp === 5000);
}

// Contracts: the first one can always be made, whatever is owned; exchanging pays nothing by itself.
{
  let feasible = true;
  let sane = true;
  for (let seed = 1; seed <= 300; seed++) {
    const random = mulberry32(seed);
    const state = newFactory(0);
    state.xp = [0, 60, 900, 4500, 80_000][seed % 5];
    if (seed % 2) for (const id of ['press', 'drawer', 'assembler'] as const) if (random() < 0.5 && MACHINES[id].level <= levelOf(state)) state.owned[id] = 1;
    for (let i = 0; i < 40; i++) {
      replaceContract(state, state.contracts[Math.floor(random() * 3)].id, random);
      replaceContract(state, state.contracts[0].id, random);
      feasible &&= (Object.keys(state.contracts[0].items) as (keyof ItemCounts)[]).every((item) => canMake(state, item));
      sane &&= state.credits === 0 && state.contracts.every((contract) => (Object.entries(contract.items) as [keyof ItemCounts, number][]).every(([item, count]) => count > 0 && count <= capacityAt(levelOf(state))[item]));
    }
  }
  check('le premier contrat est toujours faisable', feasible);
  check('aucun contrat ne dépasse la soute', sane);
  const state = newFactory(0);
  state.hold.ferriteIngot = 1000;
  let coins = 0;
  for (let i = 0; i < 40; i++) coins += deliver(state, state.contracts.find((contract) => canDeliver(state, contract))?.id ?? 0, 0, '2026-12-29', mulberry32(i))?.coins ?? 0;
  check('pièces du site : 40 par jour au plus', coins <= 40, `${coins}`);
  const works = newFactory(0);
  works.credits = 500;
  works.hold.plate = 100;
  giveToReactor(works);
  works.hold.plate = 400;
  giveToReactor(works);
  check('réacteur payé en plusieurs fois, sans rien prendre de trop', works.hold.plate === 250 && upgradeReactor(works, 1) && works.credits === 0 && works.reactor === 1);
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

console.log(failures === 0 ? '\nTout est bon.' : `\n${failures} échec(s).`);
process.exitCode = failures === 0 ? 0 : 1;
