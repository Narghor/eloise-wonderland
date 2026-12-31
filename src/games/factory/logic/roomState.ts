import { ITEMS, ITEM_IDS, UNSTORED, type ItemId } from '../data/items';
import { isMachine, type Piece } from './layout';
import type { ItemCounts, RoomSimulation } from './simulation';

// How a room is doing, in a word, for the plan of the ship. A machine that waits a moment is normal in a chain
// that works: a room is judged on what it sends to the hold first, and only looked into when nothing comes out.

export type RoomHealth = 'empty' | 'measuring' | 'ok' | 'warn' | 'bad';

export interface RoomState {
  health: RoomHealth;
  text: string;
}

/** `rates`: what the room brings to the hold per minute, null while it is too early to tell. */
export function roomState(pieces: Piece[], simulation: RoomSimulation, rates: ItemCounts | null): RoomState {
  if (pieces.length === 0) return { health: 'empty', text: 'Vide : touche pour construire' };
  const full = new Set<ItemId>();
  const missing = new Map<ItemId, number>();
  let blocked = 0;
  for (const piece of pieces) {
    if (piece.type === 'hatchOut') {
      const item = simulation.fullItemAt(piece);
      if (item && UNSTORED[item]) return { health: 'bad', text: `${ITEMS[item].name} : ne se range pas en soute` };
      if (item) full.add(item);
      continue;
    }
    const status = simulation.statusOf(piece);
    if (status?.kind === 'waiting') missing.set(status.missing, (missing.get(status.missing) ?? 0) + 1);
    if (status?.kind === 'blocked' && isMachine(piece.type)) blocked++;
  }
  // A dock that brings in an item the hold no longer has: the room starves, whatever its layout could make.
  const dry = [...new Set(pieces.filter((piece) => piece.type === 'hatchIn' && piece.item && simulation.hold[piece.item] <= 0).map((piece) => piece.item!))];
  if (dry.length > 0) return { health: 'warn', text: `Soute vide : ${dry.map((item) => ITEMS[item].plural).join(', ')}` };
  const fullText = full.size > 0 ? `Soute pleine : ${[...full].map((item) => ITEMS[item].plural).join(', ')}` : '';
  if (!rates) return full.size > 0 ? { health: 'bad', text: fullText } : { health: 'measuring', text: 'Démarrage…' };
  if (ITEM_IDS.some((item) => rates[item] > 0)) return full.size > 0 ? { health: 'warn', text: fullText } : { health: 'ok', text: 'Tourne' };
  if (full.size > 0) return { health: 'bad', text: fullText };
  if (simulation.stalls().length > 0) return { health: 'bad', text: 'La voltite est bloquée' };
  if (missing.size > 0) {
    const [item] = [...missing].sort((a, b) => b[1] - a[1])[0];
    return { health: 'warn', text: `Il manque ${ITEMS[item].some}` };
  }
  if (blocked > 0) return { health: 'bad', text: 'Arrêtée : rien ne prend ses objets' };
  return { health: 'warn', text: 'Rien n’entre en soute' };
}

/** A room that asks to be looked at. */
export function needsLook(state: RoomState): boolean {
  return state.health === 'warn' || state.health === 'bad';
}
