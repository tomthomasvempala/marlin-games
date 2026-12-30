import type { Player } from "../player/Player";
import type { GameResult } from "./GameResult";
import type { GameSnapshot } from "./GameSnapshot";
import type { GameStatus } from "./GameStatus";

export type GameMode = "OFFLINE" | "ONLINE";

/**
 * One concrete match. The session is the unit of play and synchronization;
 * the mode only decides where actions come from and where state is kept.
 *
 * `state` is `null` while the session is `WAITING` for players (online
 * rooms before the second player joins).
 */
export interface GameSession<TState> {
  readonly id: string;
  readonly gameType: string;
  readonly mode: GameMode;

  readonly players: readonly Player[];

  readonly state: TState | null;
  readonly status: GameStatus;
  readonly result: GameResult | null;

  readonly createdAt: number;
  readonly updatedAt: number;
}

/** Returns the playable snapshot of a session, or `null` if it has not started. */
export function toSnapshot<TState>(session: GameSession<TState>): GameSnapshot<TState> | null {
  if (session.status === "WAITING" || session.state === null) return null;
  return {
    players: session.players,
    state: session.state,
    status: session.status,
    result: session.result,
  };
}
