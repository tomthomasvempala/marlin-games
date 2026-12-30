import type { TurnBasedState } from "../../game/TurnBasedGame";
import type { PlayerId } from "../../player/Player";

export const CELL_COUNT = 9;

/** A wrong pick, kept so both players can see (and remember) what was revealed. */
export interface MemoryNineMiss {
  readonly playerId: PlayerId;
  /** The wrong box that was picked. */
  readonly cellIndex: number;
  /** Boxes correctly revealed (in order) before the miss. */
  readonly revealedCells: readonly number[];
}

export interface MemoryNineState extends TurnBasedState {
  /**
   * `layout[cellIndex]` is the rank (1-9) behind that tile; the UI shows ranks
   * as the letters A-I. Shuffled once per game.
   */
  readonly layout: readonly number[];
  /** Boxes revealed so far this turn, in order: `revealed[i]` holds number `i + 1`. */
  readonly revealed: readonly number[];
  readonly lastMiss: MemoryNineMiss | null;
  /** Total misses this game; lets the UI detect each new miss. */
  readonly missCount: number;
}
