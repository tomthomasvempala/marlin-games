export interface NewStroke {
  readonly id: string;
  /** Flat list of integer coordinates: [x0, y0, x1, y1, …]. */
  readonly points: readonly number[];
}

export type TicTacDrawAction =
  /** Adds a finished line in the acting player's ink. */
  | { readonly type: "draw"; readonly stroke: NewStroke }
  /** Votes to clear the board; it clears once every player has voted. */
  | { readonly type: "clear" }
  /** Withdraws this player's vote to clear. */
  | { readonly type: "cancel-clear" };
