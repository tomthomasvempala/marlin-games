import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Game, GameSnapshot } from "@/domain";
import { updateRoom } from "@/infrastructure/firebase/rooms";
import { describeError } from "../errors";
import type { PlayableSession } from "../session";
import {
  applyRoomAction,
  decodeSnapshot,
  leaveRoom,
  rematchRoom,
  startRoom,
  type RoomRecord,
  type RoomTransition,
} from "./room";

export interface OnlineGameController<TState, TAction> {
  /** `null` while waiting for the second player (or if state is unreadable). */
  readonly session: PlayableSession<TState, TAction> | null;
  readonly snapshot: GameSnapshot<TState> | null;
  rematch(): void;
  leave(): Promise<void>;
}

/**
 * Online session controller. Firebase holds the authoritative state; every
 * change is a transaction that re-runs the game rules against the latest
 * server value, so near-simultaneous moves can't both succeed.
 */
export function useOnlineGame<TState, TAction>(
  code: string,
  game: Game<TState, TAction>,
  room: RoomRecord,
  uid: string,
): OnlineGameController<TState, TAction> {
  const [pendingCount, setPendingCount] = useState(0);
  const isPending = pendingCount > 0;
  const [error, setError] = useState<string | null>(null);

  const snapshot = useMemo(() => decodeSnapshot(room, game), [room, game]);
  const isReadyToStart = room.status === "WAITING" && room.players.player2 !== undefined;

  // Either client may start the match once both seats are filled; the
  // transaction guarantees it only happens once.
  useEffect(() => {
    if (!isReadyToStart) return;
    updateRoom(code, (current) => startRoom(current, game, Date.now())).catch((cause: unknown) =>
      setError(describeError(cause)),
    );
  }, [code, game, isReadyToStart]);

  // Commits run one at a time, in order, so quick successive actions (such
  // as pen strokes) are never dropped or reordered.
  const queue = useRef<Promise<void>>(Promise.resolve());

  const commit = useCallback(
    (transition: (current: RoomRecord) => RoomTransition) => {
      setPendingCount((count) => count + 1);
      setError(null);
      const run = async () => {
        const rejection = { message: null as string | null };
        try {
          await updateRoom(code, (current) => {
            const outcome = transition(current);
            rejection.message = outcome.ok ? null : outcome.error;
            return outcome.ok ? outcome.room : undefined;
          });
          if (rejection.message) setError(rejection.message);
        } catch (cause) {
          setError(describeError(cause));
        } finally {
          setPendingCount((count) => count - 1);
        }
      };
      queue.current = queue.current.then(run);
      return queue.current;
    },
    [code],
  );

  const submitAction = useCallback(
    (action: TAction, asPlayerId?: string) => {
      if (asPlayerId !== undefined && asPlayerId !== uid) return;
      void commit((current) => applyRoomAction(current, game, uid, action, Date.now()));
    },
    [commit, game, uid],
  );

  const rematch = useCallback(() => {
    void commit((current) => rematchRoom(current, game, uid, Date.now()));
  }, [commit, game, uid]);

  const leave = useCallback(async () => {
    await updateRoom(code, (current) => leaveRoom(current, game, uid, Date.now()));
  }, [code, game, uid]);

  const clearError = useCallback(() => setError(null), []);

  const session = useMemo<PlayableSession<TState, TAction> | null>(() => {
    if (!snapshot) return null;
    return {
      mode: "ONLINE",
      snapshot,
      localPlayerIds: [uid],
      actingPlayerId: game.getActivePlayerIds(snapshot).includes(uid) ? uid : null,
      isPending,
      error,
      submitAction,
      clearError,
    };
  }, [snapshot, uid, game, isPending, error, submitAction, clearError]);

  return { session, snapshot, rematch, leave };
}
