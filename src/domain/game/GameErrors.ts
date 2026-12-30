import type { GameSnapshot } from "./GameSnapshot";

export type GameErrorCode =
  | "INVALID_PLAYER_COUNT"
  | "DUPLICATE_PLAYER"
  | "GAME_NOT_IN_PROGRESS"
  | "UNKNOWN_PLAYER"
  | "NOT_YOUR_TURN"
  | "ILLEGAL_ACTION";

export interface GameError {
  readonly code: GameErrorCode;
  readonly message: string;
}

/** Thrown for programming errors, such as starting a game with the wrong players. */
export class GameRuleError extends Error {
  readonly code: GameErrorCode;

  constructor(code: GameErrorCode, message: string) {
    super(message);
    this.name = "GameRuleError";
    this.code = code;
  }
}

export type ActionValidation =
  | { readonly valid: true }
  | { readonly valid: false; readonly error: GameError };

/** Result of attempting a state transition. Never throws for invalid moves. */
export type ActionOutcome<TState> =
  | { readonly ok: true; readonly snapshot: GameSnapshot<TState> }
  | { readonly ok: false; readonly error: GameError };

export const VALID: ActionValidation = Object.freeze({ valid: true });

export function invalid(code: GameErrorCode, message: string): ActionValidation {
  return { valid: false, error: { code, message } };
}

export function illegal(message: string): ActionValidation {
  return invalid("ILLEGAL_ACTION", message);
}
