import type { PlayerId } from "../../player/Player";

/** Drawing coordinates run from 0 to CANVAS_SIZE on both axes. */
export const CANVAS_SIZE = 1000;
/** Caps keep a board comfortably inside the room's storage limit. */
export const MAX_STROKES = 150;
export const MAX_POINTS_PER_STROKE = 80;

export interface Stroke {
  /** Client-generated id, so a drawer can match its own pending stroke. */
  readonly id: string;
  readonly playerId: PlayerId;
  /** Flat list of integer coordinates: [x0, y0, x1, y1, …]. */
  readonly points: readonly number[];
}

export interface TicTacDrawState {
  /** Every line on the board, oldest first. */
  readonly strokes: readonly Stroke[];
  /** Players who have asked to clear the board. It clears once everyone has. */
  readonly clearVotes: readonly PlayerId[];
  /** How many times the board has been cleared. */
  readonly clearCount: number;
}
