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
  /** True while an action is being committed (online). */
  readonly isPending: boolean;
  readonly error: string | null;
  submitAction(action: TAction): void;
  clearError(): void;
}
