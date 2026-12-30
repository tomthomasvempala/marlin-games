import type { GameMode, GameSnapshot, PlayerId } from "@/domain";

/**
 * What a game screen needs, independent of play mode. Offline and online
 * controllers both produce this, so game UIs never know where state lives.
 */
export interface PlayableSession<TState, TAction> {
  readonly mode: GameMode;
  readonly snapshot: GameSnapshot<TState>;
  /** Players controlled from this device (both offline, just "me" online). */
  readonly localPlayerIds: readonly PlayerId[];
  /** The local player allowed to act right now, or `null` when waiting on someone else. */
  readonly actingPlayerId: PlayerId | null;
  /** True while actions are being committed (online). */
  readonly isPending: boolean;
  readonly error: string | null;
  /**
   * Submits an action as `asPlayerId`, or as `actingPlayerId` if omitted.
   * `asPlayerId` must be a local player; it lets simultaneous games played
   * on one device say who is acting. Actions are applied in order.
   */
  submitAction(action: TAction, asPlayerId?: PlayerId): void;
  clearError(): void;
}
