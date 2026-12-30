import type { Player } from "../player/Player";
import type { GameResult } from "./GameResult";
import type { GameStatus } from "./GameStatus";

/**
 * The match data a `Game` operates on: who is playing, the game-specific
 * state, and the lifecycle. Plain, JSON-compatible data only, so it can be
 * kept in React state or synchronized through Firebase.
 */
export interface GameSnapshot<TState> {
  readonly players: readonly Player[];
  readonly state: TState;
  readonly status: GameStatus;
  readonly result: GameResult | null;
}
