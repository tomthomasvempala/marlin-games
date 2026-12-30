import { useEffect, useState } from "react";
import { ensureSignedIn } from "@/infrastructure/firebase/auth";
import {
  enterRoom,
  isPermissionDenied,
  subscribeConnection,
  subscribeRoom,
} from "@/infrastructure/firebase/rooms";
import { describeError } from "../errors";
import type { RoomRecord } from "./room";

export type OnlineRoomState =
  | { readonly phase: "connecting" }
  | { readonly phase: "error"; readonly message: string }
  | { readonly phase: "ready"; readonly uid: string; readonly room: RoomRecord };

export type ConnectionState = "connecting" | "online" | "reconnecting";

/**
 * Signs in, joins or resumes the room, and keeps a live subscription to it.
 * Remount (e.g. via `key={code}`) to switch rooms.
 */
export function useOnlineRoom(code: string, displayName: string) {
  const [state, setState] = useState<OnlineRoomState>({ phase: "connecting" });
  // Only the name at entry is used to claim a seat.
  const [joinName] = useState(displayName);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    (async () => {
      try {
        const uid = await ensureSignedIn();
        await enterRoom(code, { id: uid, displayName: joinName });
        if (cancelled) return;

        unsubscribe = subscribeRoom(
          code,
          (room) =>
            setState(
              room
                ? { phase: "ready", uid, room }
                : { phase: "error", message: "This room no longer exists." },
            ),
          (error) =>
            setState({
              phase: "error",
              message: isPermissionDenied(error)
                ? "You no longer have access to this room."
                : describeError(error),
            }),
        );
      } catch (error) {
        if (!cancelled) setState({ phase: "error", message: describeError(error) });
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [code, joinName]);

  const connection = useConnectionState();

  return { state, connection };
}

function useConnectionState(): ConnectionState {
  const [connection, setConnection] = useState<ConnectionState>("connecting");

  useEffect(() => {
    let hasConnected = false;
    return subscribeConnection((connected) => {
      if (connected) hasConnected = true;
      setConnection(connected ? "online" : hasConnected ? "reconnecting" : "connecting");
    });
  }, []);

  return connection;
}
