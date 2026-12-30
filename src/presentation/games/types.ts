import type { ComponentType } from "react";
import type { PlayableSession } from "@/application/session";
import type { Game, GameSnapshot, PlayerId } from "@/domain";
import type { StatusLine } from "./status";

/** Props every game board receives, in both offline and online modes. */
export interface GameBoardProps<TState, TAction> {
  readonly snapshot: GameSnapshot<TState>;
  /** Local player who may act right now; `null` means view-only (opponent's turn or game over). */
  readonly actingPlayerId: PlayerId | null;
  /** Players controlled from this device (both offline, just "me" online). */
  readonly localPlayerIds: readonly PlayerId[];
  /** True while a move is being committed, or when it isn't this device's turn. Turn-based boards should ignore input. */
  readonly disabled: boolean;
  /** True while actions are still being saved (online). */
  readonly isPending: boolean;
  /**
   * Submits an action. Simultaneous games played on one device can pass
   * `asPlayerId` (one of `localPlayerIds`) to say who is acting.
   */
  onAction(action: TAction, asPlayerId?: PlayerId): void;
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
  /** Whether pass-and-play offers "Start over". Defaults to true; games without an end may opt out. */
  readonly restartable?: boolean;
  /** Overrides the status line above the board; return `null` to use the default. */
  describeStatus?(session: PlayableSession<TState, TAction>): StatusLine | null;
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
