import type { Piece } from './layout';

const MAX_UNDO = 100;

/** Undo and redo of the layout only: what was produced in between stays produced. */
export class History {
  private past: Piece[][] = [];
  private future: Piece[][] = [];

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  remember(before: Piece[]): void {
    this.past.push(before);
    if (this.past.length > MAX_UNDO) this.past.shift();
    this.future = [];
  }

  undo(current: Piece[]): Piece[] {
    const before = this.past.pop();
    if (!before) return current;
    this.future.push(current);
    return before;
  }

  redo(current: Piece[]): Piece[] {
    const after = this.future.pop();
    if (!after) return current;
    this.past.push(current);
    return after;
  }
}
