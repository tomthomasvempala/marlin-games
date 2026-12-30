import { describe, expect, it } from "vitest";
import { RaceToTen } from "@/domain/game/__fixtures__/RaceToTen";
import type { Player } from "@/domain";
import {
  applyRoomAction,
  createRoomRecord,
  decodeSnapshot,
  leaveRoom,
  parseRoomRecord,
  rematchRoom,
  startRoom,
  toDatabaseValue,
  type RoomRecord,
} from "./room";
import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from "./roomCode";

const game = new RaceToTen();
const host: Player = { id: "uid-host", displayName: "Host" };
const guest: Player = { id: "uid-guest", displayName: "Guest" };

function joinedRoom(): RoomRecord {
  const room = createRoomRecord(game.gameType, host, 1);
  return { ...room, players: { ...room.players, player2: guest } };
}

function startedRoom(): RoomRecord {
  const room = startRoom(joinedRoom(), game, 2);
  if (!room) throw new Error("expected room to start");
  return room;
}

function mustApply(room: RoomRecord, playerId: string, add: number): RoomRecord {
  const outcome = applyRoomAction(room, game, playerId, { add }, 3);
  if (!outcome.ok) throw new Error(outcome.error);
  return outcome.room;
}

describe("room codes", () => {
  it("generates valid, unambiguous codes", () => {
    for (let i = 0; i < 200; i++) {
      const code = generateRoomCode();
      expect(isValidRoomCode(code)).toBe(true);
      expect(code).not.toMatch(/[01IO]/);
    }
  });

  it("normalizes user input", () => {
    expect(normalizeRoomCode(" abc-d23 ")).toBe("ABCD23");
    expect(isValidRoomCode("ABCD23")).toBe(true);
    expect(isValidRoomCode("ABCD2")).toBe(false);
    expect(isValidRoomCode("ABCDO1")).toBe(false);
  });
});

describe("room lifecycle", () => {
  it("creates a waiting room with the host in seat one", () => {
    const room = createRoomRecord(game.gameType, host, 1);
    expect(room).toMatchObject({ status: "WAITING", version: 0, players: { player1: host } });
    expect(room.players.player2).toBeUndefined();
    expect(decodeSnapshot(room, game)).toBeNull();
  });

  it("only starts once both seats are filled", () => {
    expect(startRoom(createRoomRecord(game.gameType, host, 1), game, 2)).toBeNull();

    const room = startedRoom();
    expect(room.status).toBe("IN_PROGRESS");
    expect(room.version).toBe(1);
    expect(typeof room.state).toBe("string");
    expect(startRoom(room, game, 3)).toBeNull();
  });

  it("applies valid actions and rejects invalid ones", () => {
    const room = startedRoom();
    const moved = mustApply(room, host.id, 2);

    expect(moved.version).toBe(2);
    expect(decodeSnapshot(moved, game)?.state.total).toBe(2);

    const outOfTurn = applyRoomAction(moved, game, host.id, { add: 1 }, 4);
    expect(outOfTurn).toEqual({ ok: false, error: "It is not your turn." });

    const stranger = applyRoomAction(moved, game, "uid-stranger", { add: 1 }, 4);
    expect(stranger.ok).toBe(false);
  });

  it("records the result and supports a rematch with the other player starting", () => {
    let room = startedRoom();
    room = mustApply(room, host.id, 0);
    room = mustApply(room, guest.id, 0);

    expect(room.status).toBe("COMPLETED");
    expect(room.result).toEqual({ winnerId: null, isDraw: true });
    expect(toDatabaseValue(room).result).toEqual({ isDraw: true });

    const rematch = rematchRoom(room, game, guest.id, 5);
    expect(rematch.ok).toBe(true);
    if (!rematch.ok) return;
    expect(rematch.room.status).toBe("IN_PROGRESS");
    expect(rematch.room.result).toBeUndefined();
    expect(decodeSnapshot(rematch.room, game)?.state.currentTurnPlayerId).toBe(guest.id);
  });

  it("refuses a rematch before the game is finished", () => {
    expect(rematchRoom(startedRoom(), game, host.id, 5).ok).toBe(false);
  });

  it("marks the room abandoned when a player leaves", () => {
    const left = leaveRoom(startedRoom(), game, guest.id, 6);
    expect(left).toMatchObject({ status: "ABANDONED", abandonedBy: guest.id });
    expect(leaveRoom(left!, game, host.id, 7)).toBeNull();
    expect(leaveRoom(startedRoom(), game, "uid-stranger", 7)).toBeNull();
  });

  it("lets the host cancel a waiting room", () => {
    const left = leaveRoom(createRoomRecord(game.gameType, host, 1), game, host.id, 2);
    expect(left).toMatchObject({ status: "ABANDONED", abandonedBy: host.id });
  });
});

describe("parseRoomRecord", () => {
  it("round-trips a database value", () => {
    const room = startedRoom();
    expect(parseRoomRecord(JSON.parse(JSON.stringify(toDatabaseValue(room))))).toEqual(room);
  });

  it("reads draw results stored without a winnerId", () => {
    let room = startedRoom();
    room = mustApply(room, host.id, 0);
    room = mustApply(room, guest.id, 0);
    const parsed = parseRoomRecord(JSON.parse(JSON.stringify(toDatabaseValue(room))));
    expect(parsed?.result).toEqual({ winnerId: null, isDraw: true });
  });

  it("rejects malformed data", () => {
    expect(parseRoomRecord(null)).toBeNull();
    expect(parseRoomRecord({ gameType: "x", status: "NOPE" })).toBeNull();
    expect(parseRoomRecord({ ...startedRoom(), players: {} })).toBeNull();
  });

  it("treats undecodable state as unreadable", () => {
    expect(decodeSnapshot({ ...startedRoom(), state: "{oops" }, game)).toBeNull();
    expect(decodeSnapshot({ ...startedRoom(), state: '{"total":"x"}' }, game)).toBeNull();
  });
});
