// Exits with code 1 when a rule of the factory is broken.

import { mulberry32 } from '../src/random';
import { ITEM_IDS } from '../src/games/factory/data/items';
import { FIRST_ROOM } from '../src/games/factory/data/rooms';
import { beltsOf, extendPath, singleBelt, startPath } from '../src/games/factory/logic/beltPath';
import { History } from '../src/games/factory/logic/history';
import { facingFloor, isFloor, nextId, refusal, touchesHull, withPieces, withoutPieces, type Cell, type Direction, type Piece, type PieceType } from '../src/games/factory/logic/layout';
import { RoomSimulation } from '../src/games/factory/logic/simulation';

const room = FIRST_ROOM;
let failures = 0;
function check(name: string, passed: boolean, detail = ''): void {
  if (!passed) failures++;
  console.log(`${passed ? 'ok   ' : 'ÉCHEC'} ${name}${detail ? ` (${detail})` : ''}`);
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

const drill: Piece = { id: 1, type: 'drill', x: 0, y: 0, dir: 1 };
const smelter: Piece = { id: 2, type: 'smelter', x: 4, y: 0, dir: 2 };
const store: Piece = { id: 3, type: 'hatchOut', x: 5, y: 7, dir: 1 };

// A whole chain, traced by hand: 15 ore a minute, 15 ingots a minute.
let chain = trace([drill, smelter, store], [{ x: 2, y: 0 }, { x: 4, y: 0 }], 1);
chain = trace(chain, [{ x: 5, y: 2 }, { x: 5, y: 7 }], 2);
{
  const simulation = new RoomSimulation();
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
  const simulation = new RoomSimulation();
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
  const simulation = new RoomSimulation();
  simulation.setPieces([smelter]);
  steps(simulation, 10);
  const status = simulation.statusOf(smelter);
  check('fonderie seule : en attente de minerai', status?.kind === 'waiting' && status.missing === 'ferrite');
}

// Two full lines that meet share the way out evenly.
{
  const simulation = new RoomSimulation();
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
  const passed = { ferrite: 0, ferriteIngot: 0 };
  const exit = pieces.find((piece) => piece.type === 'belt' && piece.x === 3 && piece.y === 6)!;
  for (let i = 0; i < 4 * 600; i++) {
    simulation.step();
    const carried = simulation.carriedBy(exit.id);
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
  const wall: Piece[] = [{ id: 1, type: 'smelter', x: 3, y: 3, dir: 1 }];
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
  const oven: Piece = { id: 1, type: 'smelter', x: 3, y: 3, dir: 1 };
  check('un tapis seul continue ce qui arrive', singleBelt(room, [oven], { x: 5, y: 3 }, null).dir === 1);
  check('un tapis seul mène à la machine voisine', singleBelt(room, [oven], { x: 3, y: 2 }, null).dir === 2);
  check('un tapis seul sans voisin va à droite', singleBelt(room, [], { x: 3, y: 2 }, null).dir === 1);
  const fromFront = extendPath(room, [oven], startPath({ x: 7, y: 4 }, null), { x: 4, y: 4 });
  const last = beltsOf([oven], fromFront).at(-1)!;
  check('la ligne n’entre jamais par le côté de la sortie', fromFront.end !== null && last.dir !== 3);
  const simulation = new RoomSimulation();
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
    const simulation = new RoomSimulation();
    const twin = new RoomSimulation();
    const history = new History();
    let pieces: Piece[] = [];
    for (let turn = 0; turn < 60; turn++) {
      const before = pieces;
      const action = pick(5);
      if (action <= 1) pieces = trace(pieces, Array.from({ length: 2 + pick(3) }, cell).filter((at, i) => i > 0 || pieces.every((piece) => piece.type === 'belt' || !(at.x >= piece.x - 1 && at.x <= piece.x + 1 && at.y >= piece.y - 1 && at.y <= piece.y + 1))));
      else if (action === 2) {
        const type = (['drill', 'smelter', 'hatchIn', 'hatchOut'] as PieceType[])[pick(4)];
        const piece = facingFloor(room, { id: nextId(pieces), type, ...cell(), dir: pick(4) as Direction, ...(type === 'hatchIn' ? { item: ITEM_IDS[pick(ITEM_IDS.length)] } : {}) });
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
      const count = pick(200);
      steps(simulation, count);
      // The twin plays the same time in small slices, as the live game does.
      for (let left = count; left > 0; left -= 7) steps(twin, Math.min(7, left));
      conserved &&= isConserved(simulation);
      same &&= JSON.stringify([simulation.hold, simulation.itemsInRoom()]) === JSON.stringify([twin.hold, twin.itemsInRoom()]);
      const taken = new Set<string>();
      for (const piece of pieces) {
        const size = piece.type === 'drill' || piece.type === 'smelter' ? 2 : 1;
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

console.log(failures === 0 ? '\nTout est bon.' : `\n${failures} échec(s).`);
process.exitCode = failures === 0 ? 0 : 1;
