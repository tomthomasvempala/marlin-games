import { get, onValue, ref, runTransaction, set } from "firebase/database";
import {
  createRoomRecord,
  parseRoomRecord,
  toDatabaseValue,
  type RoomRecord,
} from "@/application/online/room";
import { generateRoomCode } from "@/application/online/roomCode";
import type { Player } from "@/domain";
import { getFirebase } from "./firebase";

const MAX_CREATE_ATTEMPTS = 5;

/** The room doesn't exist, is full, or is closed. Rules make these indistinguishable. */
export class RoomUnavailableError extends Error {
  constructor() {
    super("That room doesn't exist, is already full, or has closed.");
    this.name = "RoomUnavailableError";
  }
}

export function isPermissionDenied(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { code, message } = error as { code?: unknown; message?: unknown };
  return (
    (typeof code === "string" && code.toUpperCase() === "PERMISSION_DENIED") ||
    (typeof message === "string" && /permission[_ ]denied/i.test(message))
  );
}

function roomRef(code: string) {
  return ref(getFirebase().db, `rooms/${code}`);
}

/** Creates a room with the host in seat one. Retries on (unlikely) code collisions. */
export async function createRoom(gameType: string, host: Player): Promise<string> {
  for (let attempt = 0; attempt < MAX_CREATE_ATTEMPTS; attempt++) {
    const code = generateRoomCode();
    try {
      // Rules only allow creating a room that doesn't exist yet, so a
      // collision surfaces as a permission error.
      await set(roomRef(code), toDatabaseValue(createRoomRecord(gameType, host, Date.now())));
      return code;
    } catch (error) {
      if (!isPermissionDenied(error)) throw error;
    }
  }
  throw new Error("Couldn't create a room. Please try again.");
}

async function readRoomAsMember(code: string): Promise<RoomRecord | null> {
  try {
    const snapshot = await get(roomRef(code));
    return snapshot.exists() ? parseRoomRecord(snapshot.val()) : null;
  } catch (error) {
    if (isPermissionDenied(error)) return null;
    throw error;
  }
}

/**
 * Resumes a room this user already belongs to, or claims the open second
 * seat. Rules only let members read a room, so a failed read means "not a
 * member yet".
 */
export async function enterRoom(code: string, player: Player): Promise<RoomRecord> {
  const existing = await readRoomAsMember(code);
  if (existing) return existing;

  try {
    await set(ref(getFirebase().db, `rooms/${code}/players/player2`), {
      id: player.id,
      displayName: player.displayName,
    });
  } catch (error) {
    if (!isPermissionDenied(error)) throw error;
    // A concurrent attempt from this same device may have already joined.
    const joined = await readRoomAsMember(code);
    if (joined) return joined;
    throw new RoomUnavailableError();
  }

  const joined = await readRoomAsMember(code);
  if (!joined) throw new RoomUnavailableError();
  return joined;
}

export function subscribeRoom(
  code: string,
  onRoom: (room: RoomRecord | null) => void,
  onError: (error: Error) => void,
): () => void {
  return onValue(roomRef(code), (snapshot) => onRoom(parseRoomRecord(snapshot.val())), onError);
}

/**
 * Atomically transforms the room against the latest server state. The
 * updater may run several times; return `undefined` to abort. Resolves to
 * whether the change was committed.
 */
export async function updateRoom(
  code: string,
  updater: (room: RoomRecord) => RoomRecord | null | undefined,
): Promise<boolean> {
  const result = await runTransaction(roomRef(code), (raw: unknown) => {
    // A cold local cache reports null first; returning it unchanged makes
    // the SDK retry with the server value.
    if (raw === null) return raw;
    const room = parseRoomRecord(raw);
    if (!room) return undefined;
    const next = updater(room);
    return next ? toDatabaseValue(next) : undefined;
  });
  return result.committed;
}

/** Realtime Database connection state, for the reconnecting indicator. */
export function subscribeConnection(onChange: (connected: boolean) => void): () => void {
  return onValue(ref(getFirebase().db, ".info/connected"), (snapshot) =>
    onChange(snapshot.val() === true),
  );
}
