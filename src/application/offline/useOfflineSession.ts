import { useCallback, useMemo, useState } from "react";
import type { Game, Player } from "@/domain";
import type { PlayableSession } from "../session";

export interface OfflineSessionController<TState, TAction> {
  readonly session: PlayableSession<TState, TAction>;
  /** Starts a new match with the same players (alternating who starts). */
  restart(): void;
}

/**
 * Pass-and-play on one device. State lives in memory only; refreshing the
 * page ends the match.
 */
export function useOfflineSession<TState, TAction>(
  game: Game<TState, TAction>,
  players: readonly Player[],
): OfflineSessionController<TState, TAction> {
  const [snapshot, setSnapshot] = useState(() => game.start(players));
  const [error, setError] = useState<string | null>(null);

  const localPlayerIds = useMemo(() => players.map((player) => player.id), [players]);
  const actingPlayerId =
    game.getActivePlayerIds(snapshot).find((id) => localPlayerIds.includes(id)) ?? null;

  const submitAction = useCallback(
    (action: TAction) => {
      if (!actingPlayerId) return;
      const outcome = game.applyAction(snapshot, actingPlayerId, action);
      if (outcome.ok) {
        setSnapshot(outcome.snapshot);
        setError(null);
      } else {
        setError(outcome.error.message);
      }
    },
    [game, snapshot, actingPlayerId],
  );

  const restart = useCallback(() => {
    setSnapshot((previous) => game.rematch(previous));
    setError(null);
  }, [game]);

  const clearError = useCallback(() => setError(null), []);

  return {
    session: {
      mode: "OFFLINE",
      snapshot,
      localPlayerIds,
      actingPlayerId,
      isPending: false,
      error,
      submitAction,
      clearError,
    },
    restart,
  };
}
