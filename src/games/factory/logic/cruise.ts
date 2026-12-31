import { ITEM_IDS } from '../data/items';
import { STEPS_PER_SECOND, type MachineId } from '../data/machines';
import type { Piece } from './layout';
import { RoomSimulation, noItems, type ItemCounts } from './simulation';

// What a room sends to the hold and takes from it each minute once its chains run steadily: worked out at once, on a
// copy of the room started empty, so the numbers are right the moment a layout changes, without the minute it takes
// to fill the belts. The copy's hold is half full of everything: it shows what the layout does when the hold neither
// lacks nor overflows (the state of the room tells when it does).

/** Long enough for the slowest chain to fill. */
const WARM_SECONDS = 180;
/** Four minutes: 7.5 a minute comes out as 30 whole items. */
const MEASURE_SECONDS = 240;

export function cruiseRates(pieces: Piece[], capacity: ItemCounts, speeds: Readonly<Record<MachineId, number>>): ItemCounts {
  const hold = noItems();
  for (const item of ITEM_IDS) hold[item] = Math.floor(capacity[item] / 2);
  const simulation = new RoomSimulation(hold, capacity, speeds);
  simulation.setPieces(pieces);
  for (let i = 0; i < WARM_SECONDS * STEPS_PER_SECOND; i++) simulation.step();
  const before = { ...simulation.stored };
  for (let i = 0; i < MEASURE_SECONDS * STEPS_PER_SECOND; i++) simulation.step();
  const rates = noItems();
  for (const item of ITEM_IDS) rates[item] = Math.round(((simulation.stored[item] - before[item]) * 600) / MEASURE_SECONDS) / 10;
  return rates;
}
