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
  return cruise(pieces, capacity, speeds).rates;
}

/** What a room does each minute once running steadily. */
export interface Cruise {
  /** What goes to the hold, less what is taken from it. */
  rates: ItemCounts;
  /** All that the machines of the room make. */
  made: ItemCounts;
  /** Taken from the hold by the arrival docks, and sent to it by the shipping docks. */
  taken: ItemCounts;
  sent: ItemCounts;
}

export function cruise(pieces: Piece[], capacity: ItemCounts, speeds: Readonly<Record<MachineId, number>>): Cruise {
  const hold = noItems();
  for (const item of ITEM_IDS) hold[item] = Math.floor(capacity[item] / 2);
  const simulation = new RoomSimulation(hold, capacity, speeds);
  simulation.setPieces(pieces);
  for (let i = 0; i < WARM_SECONDS * STEPS_PER_SECOND; i++) simulation.step();
  const stored = { ...simulation.stored };
  const made = { ...simulation.made };
  const taken = { ...simulation.taken };
  const sent = { ...simulation.sent };
  for (let i = 0; i < MEASURE_SECONDS * STEPS_PER_SECOND; i++) simulation.step();
  const perMinute = (now: ItemCounts, then: ItemCounts): ItemCounts => {
    const rates = noItems();
    for (const item of ITEM_IDS) rates[item] = Math.round(((now[item] - then[item]) * 600) / MEASURE_SECONDS) / 10;
    return rates;
  };
  return { rates: perMinute(simulation.stored, stored), made: perMinute(simulation.made, made), taken: perMinute(simulation.taken, taken), sent: perMinute(simulation.sent, sent) };
}
