import type { Player, PlayerId } from "../../player/Player";
import type { StartOptions } from "../Game";
import { illegal, VALID, type ActionValidation } from "../GameErrors";
import { drawResult, winResult, type GameResult } from "../GameResult";
import type { TurnBasedState } from "../TurnBasedGame";
import { TwoPlayerTurnBasedGame } from "../TwoPlayerTurnBasedGame";

/**
 * Test-only game: players alternately add 0, 1 or 2 to a shared total.
 * Whoever reaches exactly `TARGET` wins. Two passes (adding 0) in a row is
 * a draw.
 */
export interface RaceState extends TurnBasedState {
  readonly total: number;
  readonly consecutivePasses: number;
  readonly lastMoverId: PlayerId | null;
}

export interface RaceAction {
  readonly add: number;
}

export const TARGET = 10;

export class RaceToTen extends TwoPlayerTurnBasedGame<RaceState, RaceAction> {
  readonly gameType = "race-to-ten";

  isState(value: unknown): value is RaceState {
    if (typeof value !== "object" || value === null) return false;
    const v = value as Record<string, unknown>;
    return (
      typeof v.total === "number" &&
      typeof v.consecutivePasses === "number" &&
      typeof v.currentTurnPlayerId === "string" &&
      typeof v.startingPlayerId === "string" &&
      (v.lastMoverId === null || typeof v.lastMoverId === "string")
    );
  }

  checkGameOver(state: RaceState): GameResult | null {
    if (state.total === TARGET && state.lastMoverId) return winResult(state.lastMoverId);
    if (state.consecutivePasses >= 2) return drawResult();
    return null;
  }

  protected createInitialState(players: readonly Player[], options: StartOptions): RaceState {
    const startingPlayerId = this.resolveStartingPlayerId(players, options);
    return {
      total: 0,
      consecutivePasses: 0,
      lastMoverId: null,
      currentTurnPlayerId: startingPlayerId,
      startingPlayerId,
    };
  }

  protected validateRules(state: RaceState, _playerId: PlayerId, action: RaceAction): ActionValidation {
    if (![0, 1, 2].includes(action.add)) return illegal("You can only add 0, 1 or 2.");
    if (state.total + action.add > TARGET) return illegal(`The total cannot exceed ${TARGET}.`);
    return VALID;
  }

  protected applyRules(state: RaceState, playerId: PlayerId, action: RaceAction): RaceState {
    return {
      ...state,
      total: state.total + action.add,
      consecutivePasses: action.add === 0 ? state.consecutivePasses + 1 : 0,
      lastMoverId: playerId,
    };
  }
}
