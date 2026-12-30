import { useCallback, useMemo, useRef, useState } from "react";
import type { Game, Player, PlayerId } from "@/domain";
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
  // Latest snapshot for event handlers, so several actions in one event
  // (or in quick succession) each build on the previous one.
  const latest = useRef(snapshot);
  const [error, setError] = useState<string | null>(null);

  const localPlayerIds = useMemo(() => players.map((player) => player.id), [players]);
  const actingPlayerId =
    game.getActivePlayerIds(snapshot).find((id) => localPlayerIds.includes(id)) ?? null;

  const submitAction = useCallback(
    (action: TAction, asPlayerId?: PlayerId) => {
      const current = latest.current;
      const playerId =
        asPlayerId ?? game.getActivePlayerIds(current).find((id) => localPlayerIds.includes(id));
      if (!playerId || !localPlayerIds.includes(playerId)) return;

      const outcome = game.applyAction(current, playerId, action);
      if (outcome.ok) {
        latest.current = outcome.snapshot;
        setSnapshot(outcome.snapshot);
        setError(null);
      } else {
        setError(outcome.error.message);
      }
    },
    [game, localPlayerIds],
  );

  const restart = useCallback(() => {
    const next = game.rematch(latest.current);
    latest.current = next;
    setSnapshot(next);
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
