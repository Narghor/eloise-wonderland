import { ITEM_IDS } from '../data/items';
import type { RoomId } from '../data/rooms';
import type { MachineId } from '../data/machines';
import { capacityOf, speedLevels, type FactoryState } from './progress';
import { RoomSimulation, noItems, type ItemCounts } from './simulation';

// The whole ship: one simulation per open room, all on the same hold. Rooms play in the order they were opened,
// so the same steps always give the same result.

/** What each room made, used and stored up to a moment, in the order they play. */
export interface Counters {
  rooms: { made: ItemCounts; used: ItemCounts; stored: ItemCounts }[];
}

export class ShipSimulation {
  private readonly rooms = new Map<RoomId, RoomSimulation>();
  private order: RoomSimulation[] = [];
  private capacity: ItemCounts;
  /** Shared by every room and changed in place, so a speed upgrade reaches them all at once. */
  private readonly speeds: Record<MachineId, number>;

  constructor(private readonly state: FactoryState) {
    this.capacity = capacityOf(state);
    this.speeds = speedLevels(state);
    this.sync();
  }

  /** After a project: the hold may keep more, the machines may work faster. */
  refreshLimits(): void {
    Object.assign(this.speeds, speedLevels(this.state));
    this.capacity = capacityOf(this.state);
    for (const simulation of this.order) simulation.capacity = this.capacity;
  }

  /** Takes in the rooms opened since: each starts from what the save kept of it. */
  sync(): void {
    for (const room of this.state.rooms) {
      if (this.rooms.has(room.id)) continue;
      const simulation = new RoomSimulation(this.state.hold, this.capacity, this.speeds);
      simulation.restore(room.pieces, room.contents);
      this.rooms.set(room.id, simulation);
    }
    this.order = this.state.rooms.map((room) => this.rooms.get(room.id)!);
  }

  /** A room whose layout changed outside its screen (it grew). */
  relayout(id: RoomId): void {
    const room = this.state.rooms.find((candidate) => candidate.id === id);
    if (room) this.room(id).setPieces(room.pieces);
  }

  room(id: RoomId): RoomSimulation {
    return this.rooms.get(id)!;
  }

  step(): void {
    for (const simulation of this.order) simulation.step();
  }

  /** What every room brought to the hold, less what they took from it, since the game was opened. */
  stored(): ItemCounts {
    return this.sum((simulation) => simulation.stored);
  }

  made(): ItemCounts {
    return this.sum((simulation) => simulation.made);
  }

  used(): ItemCounts {
    return this.sum((simulation) => simulation.used);
  }

  counters(): Counters {
    return { rooms: this.order.map(({ made, used, stored }) => ({ made: { ...made }, used: { ...used }, stored: { ...stored } })) };
  }

  /**
   * Adds what happened between two moments as many times again, the rooms left as they are: what came into the
   * hold comes in again, and what was made is counted as used in the rooms, so items are still all accounted for.
   */
  repeat(first: Counters, last: Counters, times: number): void {
    this.order.forEach((simulation, i) => {
      const from = first.rooms[i];
      const to = last.rooms[i];
      for (const item of ITEM_IDS) {
        const stored = (to.stored[item] - from.stored[item]) * times;
        const made = (to.made[item] - from.made[item]) * times;
        simulation.stored[item] += stored;
        simulation.made[item] += made;
        simulation.used[item] += made - stored;
        this.state.hold[item] += stored;
      }
    });
  }

  capacityNow(): ItemCounts {
    return this.capacity;
  }

  itemsInRooms(): ItemCounts {
    return this.sum((simulation) => simulation.itemsInRoom());
  }

  /** Writes what each room holds into the state, before saving. */
  keep(): void {
    for (const room of this.state.rooms) room.contents = this.room(room.id).contents();
  }

  private sum(of: (simulation: RoomSimulation) => ItemCounts): ItemCounts {
    const total = noItems();
    for (const simulation of this.order) {
      const counts = of(simulation);
      for (const item of ITEM_IDS) total[item] += counts[item];
    }
    return total;
  }
}
