import type { ComponentType } from "react";
import type { Game, GameSnapshot, PlayerId } from "@/domain";

/** Props every game board receives, in both offline and online modes. */
export interface GameBoardProps<TState, TAction> {
  readonly snapshot: GameSnapshot<TState>;
  /** Local player who may act right now; `null` means view-only (opponent's turn or game over). */
  readonly actingPlayerId: PlayerId | null;
  /** Players controlled from this device (both offline, just "me" online). */
  readonly localPlayerIds: readonly PlayerId[];
  /** True while a move is being committed; boards should ignore input. */
  readonly disabled: boolean;
  onAction(action: TAction): void;
}

/**
 * Everything the platform needs to list and host a game: the rules plus
 * presentation. Register new modules in `registry.ts`.
 */
export interface GameModule<TState, TAction> {
  readonly game: Game<TState, TAction>;
  readonly title: string;
  readonly description: string;
  /** Optional emoji or short glyph for cards and headers; the title's initials are used otherwise. */
  readonly icon?: string;
  /** Short rule bullets shown on the game's page. */
  readonly howToPlay?: readonly string[];
  readonly Board: ComponentType<GameBoardProps<TState, TAction>>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyGameModule = GameModule<any, any>;

/** Type-checks a module against its own state/action types before registering it. */
export function defineGameModule<TState, TAction>(
  module: GameModule<TState, TAction>,
): AnyGameModule {
  return module;
}
