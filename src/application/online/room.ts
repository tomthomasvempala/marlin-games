import {
  isGameResult,
  isGameStatus,
  isPlayer,
  type Game,
  type GameResult,
  type GameSession,
  type GameSnapshot,
  type GameStatus,
  type Player,
  type PlayerId,
} from "@/domain";

/**
 * Persisted shape of an online room (`rooms/{code}` in Realtime Database).
 *
 * Realtime Database drops `null` values and empty arrays and can turn sparse
 * arrays into objects, so the game-specific `state` is stored as a JSON
 * string. That keeps every game's state round-tripping exactly without
 * per-game storage code. Optional fields are omitted (never `undefined`),
 * because the SDK rejects `undefined` values.
 */
export interface RoomRecord {
  readonly gameType: string;
  readonly status: GameStatus;
  readonly createdAt: number;
  readonly updatedAt: number;
  /** Incremented on every state change. */
  readonly version: number;
  readonly players: {
    readonly player1: Player;
    readonly player2?: Player;
  };
  readonly state?: string;
  readonly result?: GameResult;
  readonly abandonedBy?: PlayerId;
}

/**
 * Upper bound for a room's encoded game state. Sized for a full Tic-Tac-Draw
 * board (150 lines of up to 80 points, about 160 KB). Must match
 * database.rules.json.
 */
export const MAX_STATE_LENGTH = 250_000;

export type RoomTransition =
  | { readonly ok: true; readonly room: RoomRecord }
  | { readonly ok: false; readonly error: string };

export function createRoomRecord(gameType: string, host: Player, now: number): RoomRecord {
  return {
    gameType,
    status: "WAITING",
    createdAt: now,
    updatedAt: now,
    version: 0,
    players: { player1: { id: host.id, displayName: host.displayName } },
  };
}

/** Validates untrusted data read from the database. */
export function parseRoomRecord(raw: unknown): RoomRecord | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const players = r.players as Record<string, unknown> | undefined;

  if (
    typeof r.gameType !== "string" ||
    !isGameStatus(r.status) ||
    typeof r.createdAt !== "number" ||
    typeof r.updatedAt !== "number" ||
    typeof r.version !== "number" ||
    typeof players !== "object" ||
    players === null ||
    !isPlayer(players.player1) ||
    (players.player2 !== undefined && !isPlayer(players.player2)) ||
    (r.state !== undefined && typeof r.state !== "string") ||
    (r.result !== undefined && !isGameResult(r.result)) ||
    (r.abandonedBy !== undefined && typeof r.abandonedBy !== "string")
  ) {
    return null;
  }

  return omitUndefined({
    gameType: r.gameType,
    status: r.status,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    version: r.version,
    players: omitUndefined({
      player1: pickPlayer(players.player1),
      player2: players.player2 ? pickPlayer(players.player2 as Player) : undefined,
    }),
    state: r.state as string | undefined,
    result: r.result ? normalizeResult(r.result as GameResult) : undefined,
    abandonedBy: r.abandonedBy as string | undefined,
  });
}

export function roomPlayers(room: RoomRecord): Player[] {
  const { player1, player2 } = room.players;
  return player2 ? [player1, player2] : [player1];
}

export function isRoomMember(room: RoomRecord, uid: PlayerId): boolean {
  return roomPlayers(room).some((player) => player.id === uid);
}

/** Decodes the game snapshot, or `null` if the room hasn't started or the state is invalid. */
export function decodeSnapshot<TState>(
  room: RoomRecord,
  game: Game<TState, unknown>,
): GameSnapshot<TState> | null {
  if (room.status === "WAITING" || room.state === undefined) return null;
  let state: unknown;
  try {
    state = JSON.parse(room.state);
  } catch {
    return null;
  }
  if (!game.isState(state)) return null;
  return {
    players: roomPlayers(room),
    state,
    status: room.status,
    result: room.result ?? null,
  };
}

export function roomToSession<TState>(
  code: string,
  room: RoomRecord,
  game: Game<TState, unknown>,
): GameSession<TState> {
  const snapshot = decodeSnapshot(room, game);
  return {
    id: code,
    gameType: room.gameType,
    mode: "ONLINE",
    players: roomPlayers(room),
    state: snapshot?.state ?? null,
    status: room.status,
    result: room.result ?? null,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  };
}

/** Starts the match once both seats are filled. Returns `null` when there is nothing to do. */
export function startRoom<TState>(
  room: RoomRecord,
  game: Game<TState, unknown>,
  now: number,
): RoomRecord | null {
  if (room.status !== "WAITING" || !room.players.player2) return null;
  return writeSnapshot(room, game.start(roomPlayers(room)), now);
}

export function applyRoomAction<TState, TAction>(
  room: RoomRecord,
  game: Game<TState, TAction>,
  playerId: PlayerId,
  action: TAction,
  now: number,
): RoomTransition {
  const snapshot = decodeSnapshot(room, game);
  if (!snapshot) return { ok: false, error: "This game hasn't started yet." };
  const outcome = game.applyAction(snapshot, playerId, action);
  if (!outcome.ok) return { ok: false, error: outcome.error.message };
  return { ok: true, room: writeSnapshot(room, outcome.snapshot, now) };
}

export function rematchRoom<TState>(
  room: RoomRecord,
  game: Game<TState, unknown>,
  playerId: PlayerId,
  now: number,
): RoomTransition {
  if (!isRoomMember(room, playerId)) return { ok: false, error: "You are not in this room." };
  if (room.status !== "COMPLETED") return { ok: false, error: "The current game isn't finished." };
  const snapshot = decodeSnapshot(room, game);
  if (!snapshot) return { ok: false, error: "Could not read the game state." };
  return { ok: true, room: writeSnapshot(room, game.rematch(snapshot), now) };
}

/** Deliberate leave: closes the room for both players. `null` if already closed. */
export function leaveRoom<TState>(
  room: RoomRecord,
  game: Game<TState, unknown>,
  playerId: PlayerId,
  now: number,
): RoomRecord | null {
  if (room.status === "ABANDONED" || !isRoomMember(room, playerId)) return null;
  const snapshot = decodeSnapshot(room, game);
  const base = snapshot ? writeSnapshot(room, game.abandon(snapshot), now) : room;
  return {
    ...base,
    status: "ABANDONED",
    abandonedBy: playerId,
    updatedAt: now,
    version: room.version + 1,
  };
}

function writeSnapshot<TState>(
  room: RoomRecord,
  snapshot: GameSnapshot<TState>,
  now: number,
): RoomRecord {
  const state = JSON.stringify(snapshot.state);
  if (state.length > MAX_STATE_LENGTH) {
    throw new Error(`Game state exceeds ${MAX_STATE_LENGTH} characters.`);
  }
  const next: Mutable<RoomRecord> = {
    ...room,
    status: snapshot.status,
    state,
    version: room.version + 1,
    updatedAt: now,
  };
  if (snapshot.result) next.result = normalizeResult(snapshot.result);
  else delete next.result;
  return next;
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

function pickPlayer(player: Player): Player {
  return { id: player.id, displayName: player.displayName };
}

/** Database form of a result: `winnerId` is omitted for draws. */
function normalizeResult(result: GameResult): GameResult {
  return result.isDraw || !result.winnerId
    ? { winnerId: null, isDraw: true }
    : { winnerId: result.winnerId, isDraw: false };
}

function omitUndefined<T extends object>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as T;
}

/** Strips `null`s for writing; Realtime Database treats `null` as "delete". */
export function toDatabaseValue(room: RoomRecord): Record<string, unknown> {
  const { result, ...rest } = room;
  return {
    ...rest,
    ...(result ? { result: result.isDraw ? { isDraw: true } : result } : {}),
  };
}
