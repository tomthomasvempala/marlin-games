import type { Player, PlayerId } from "../player/Player";
import { GameRuleError } from "./GameErrors";
import { TurnBasedGame, type TurnBasedState } from "./TurnBasedGame";

/** Specializes `TurnBasedGame` for exactly two alternating players. */
export abstract class TwoPlayerTurnBasedGame<
  TState extends TurnBasedState,
  TAction,
> extends TurnBasedGame<TState, TAction> {
  readonly minPlayers = 2;
  readonly maxPlayers = 2;

  getOpponentId(players: readonly Player[], playerId: PlayerId): PlayerId {
    if (!players.some((player) => player.id === playerId)) {
      throw new GameRuleError("UNKNOWN_PLAYER", "Player is not in this game.");
    }
    const opponent = players.find((player) => player.id !== playerId);
    if (!opponent) throw new GameRuleError("UNKNOWN_PLAYER", "Opponent not found.");
    return opponent.id;
  }

  /** Seat index (0 or 1), handy for mapping players to marks/colours. */
  getSeat(players: readonly Player[], playerId: PlayerId): 0 | 1 {
    const index = players.findIndex((player) => player.id === playerId);
    if (index !== 0 && index !== 1) {
      throw new GameRuleError("UNKNOWN_PLAYER", "Player is not in this game.");
    }
    return index;
  }
}
