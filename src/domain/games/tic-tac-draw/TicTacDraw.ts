import { Game, type StartOptions } from "../../game/Game";
import { illegal, VALID, type ActionValidation } from "../../game/GameErrors";
import type { GameResult } from "../../game/GameResult";
import type { Player, PlayerId } from "../../player/Player";
import type { NewStroke, TicTacDrawAction } from "./TicTacDrawAction";
import {
  CANVAS_SIZE,
  MAX_POINTS_PER_STROKE,
  MAX_STROKES,
  type Stroke,
  type TicTacDrawState,
} from "./TicTacDrawState";

const STROKE_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

/**
 * Tic-Tac-Draw: a shared tic-tac-toe board with no rules. Players draw
 * whatever they like, whenever they like, each in their own ink. There are no
 * turns and no winner. Clearing the board needs everyone's agreement.
 *
 * One player is allowed, which makes it a simple sketch pad at one table.
 * Online rooms always seat two.
 *
 * The first game built directly on `Game` rather than `TurnBasedGame`: every
 * player is active at all times.
 */
export class TicTacDraw extends Game<TicTacDrawState, TicTacDrawAction> {
  readonly gameType = "tic-tac-draw";
  readonly minPlayers = 1;
  readonly maxPlayers = 2;

  isState(value: unknown): value is TicTacDrawState {
    if (typeof value !== "object" || value === null) return false;
    const v = value as Record<string, unknown>;
    return (
      Array.isArray(v.strokes) &&
      v.strokes.length <= MAX_STROKES &&
      v.strokes.every(isStroke) &&
      Array.isArray(v.clearVotes) &&
      v.clearVotes.every((id) => typeof id === "string") &&
      Number.isInteger(v.clearCount) &&
      (v.clearCount as number) >= 0
    );
  }

  /** Drawing never ends on its own. */
  checkGameOver(): GameResult | null {
    return null;
  }

  protected createInitialState(_players: readonly Player[], _options: StartOptions): TicTacDrawState {
    return { strokes: [], clearVotes: [], clearCount: 0 };
  }

  protected validateRules(state: TicTacDrawState, playerId: PlayerId, action: TicTacDrawAction): ActionValidation {
    switch (action?.type) {
      case "draw":
        if (state.strokes.length >= MAX_STROKES) return illegal("The board is full. Clear it to keep drawing.");
        if (!isNewStroke(action.stroke)) return illegal("That line couldn't be drawn.");
        if (state.strokes.some((stroke) => stroke.id === action.stroke.id)) {
          return illegal("That line is already on the board.");
        }
        return VALID;
      case "clear":
        return state.clearVotes.includes(playerId)
          ? illegal("You've already asked to clear the board.")
          : VALID;
      case "cancel-clear":
        return state.clearVotes.includes(playerId)
          ? VALID
          : illegal("You haven't asked to clear the board.");
      default:
        return illegal("Unknown action.");
    }
  }

  protected applyRules(
    state: TicTacDrawState,
    playerId: PlayerId,
    action: TicTacDrawAction,
    players: readonly Player[],
  ): TicTacDrawState {
    switch (action.type) {
      case "draw":
        return {
          ...state,
          strokes: [...state.strokes, { id: action.stroke.id, playerId, points: [...action.stroke.points] }],
        };
      case "clear": {
        const clearVotes = [...state.clearVotes, playerId];
        const everyoneAgrees = players.every((player) => clearVotes.includes(player.id));
        return everyoneAgrees
          ? { strokes: [], clearVotes: [], clearCount: state.clearCount + 1 }
          : { ...state, clearVotes };
      }
      case "cancel-clear":
        return { ...state, clearVotes: state.clearVotes.filter((id) => id !== playerId) };
    }
  }
}

function isPointList(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    value.length <= MAX_POINTS_PER_STROKE * 2 &&
    value.length % 2 === 0 &&
    value.every((n) => Number.isInteger(n) && n >= 0 && n <= CANVAS_SIZE)
  );
}

function isNewStroke(value: unknown): value is NewStroke {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === "string" && STROKE_ID_PATTERN.test(v.id) && isPointList(v.points);
}

function isStroke(value: unknown): value is Stroke {
  return isNewStroke(value) && typeof (value as unknown as Record<string, unknown>).playerId === "string";
}
