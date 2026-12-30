import { describe, expect, it } from "vitest";
import type { Player } from "../player/Player";
import { RaceToTen, TARGET, type RaceAction, type RaceState } from "./__fixtures__/RaceToTen";
import { GameRuleError } from "./GameErrors";
import type { GameSnapshot } from "./GameSnapshot";

const alice: Player = { id: "alice", displayName: "Alice" };
const bob: Player = { id: "bob", displayName: "Bob" };
const game = new RaceToTen();

function play(snapshot: GameSnapshot<RaceState>, moves: [string, RaceAction][]) {
  let current = snapshot;
  for (const [playerId, action] of moves) {
    const outcome = game.applyAction(current, playerId, action);
    if (!outcome.ok) throw new Error(outcome.error.message);
    current = outcome.snapshot;
  }
  return current;
}

describe("Game.start", () => {
  it("creates an in-progress snapshot with the first player to move", () => {
    const snapshot = game.start([alice, bob]);
    expect(snapshot.status).toBe("IN_PROGRESS");
    expect(snapshot.result).toBeNull();
    expect(snapshot.players).toEqual([alice, bob]);
    expect(game.getCurrentTurn(snapshot)).toBe("alice");
  });

  it("honours a requested starting player", () => {
    const snapshot = game.start([alice, bob], { startingPlayerId: "bob" });
    expect(game.getCurrentTurn(snapshot)).toBe("bob");
  });

  it("rejects the wrong number of players", () => {
    expect(() => game.start([alice])).toThrow(GameRuleError);
    expect(() => game.start([alice, bob, { id: "carol", displayName: "Carol" }])).toThrow(
      GameRuleError,
    );
  });

  it("rejects duplicate player ids", () => {
    expect(() => game.start([alice, { ...alice, displayName: "Alice 2" }])).toThrow(/unique/);
  });

  it("rejects an unknown starting player", () => {
    expect(() => game.start([alice, bob], { startingPlayerId: "mallory" })).toThrow(GameRuleError);
  });
});

describe("Game.applyAction", () => {
  it("applies a valid move without mutating the previous snapshot", () => {
    const before = game.start([alice, bob]);
    const outcome = game.applyAction(before, "alice", { add: 2 });

    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.snapshot.state.total).toBe(2);
    expect(before.state.total).toBe(0);
  });

  it("advances the turn after a non-terminal move", () => {
    const snapshot = play(game.start([alice, bob]), [["alice", { add: 1 }]]);
    expect(game.getCurrentTurn(snapshot)).toBe("bob");
    expect(game.getActivePlayerIds(snapshot)).toEqual(["bob"]);
  });

  it("rejects moves from unknown players", () => {
    const outcome = game.applyAction(game.start([alice, bob]), "mallory", { add: 1 });
    expect(outcome).toMatchObject({ ok: false, error: { code: "UNKNOWN_PLAYER" } });
  });

  it("rejects out-of-turn moves", () => {
    const outcome = game.applyAction(game.start([alice, bob]), "bob", { add: 1 });
    expect(outcome).toMatchObject({ ok: false, error: { code: "NOT_YOUR_TURN" } });
  });

  it("rejects moves that break the game rules", () => {
    const outcome = game.applyAction(game.start([alice, bob]), "alice", { add: 3 });
    expect(outcome).toMatchObject({ ok: false, error: { code: "ILLEGAL_ACTION" } });
  });

  it("completes the game with a winner and stops accepting moves", () => {
    const moves: [string, RaceAction][] = [];
    let total = 0;
    let turn = 0;
    while (total < TARGET) {
      moves.push([turn % 2 === 0 ? "alice" : "bob", { add: 2 }]);
      total += 2;
      turn += 1;
    }
    const finished = play(game.start([alice, bob]), moves);

    expect(finished.status).toBe("COMPLETED");
    expect(finished.result).toEqual({ winnerId: "alice", isDraw: false });
    expect(game.getCurrentTurn(finished)).toBeNull();
    expect(game.getActivePlayerIds(finished)).toEqual([]);
    // The turn is not advanced on the terminal move.
    expect(finished.state.currentTurnPlayerId).toBe("alice");

    const after = game.applyAction(finished, "bob", { add: 0 });
    expect(after).toMatchObject({ ok: false, error: { code: "GAME_NOT_IN_PROGRESS" } });
  });

  it("supports draws", () => {
    const finished = play(game.start([alice, bob]), [
      ["alice", { add: 0 }],
      ["bob", { add: 0 }],
    ]);
    expect(finished.status).toBe("COMPLETED");
    expect(finished.result).toEqual({ winnerId: null, isDraw: true });
  });

  it("freezes the completed result", () => {
    const finished = play(game.start([alice, bob]), [
      ["alice", { add: 0 }],
      ["bob", { add: 0 }],
    ]);
    expect(Object.isFrozen(finished.result)).toBe(true);
  });
});

describe("lifecycle", () => {
  it("abandons an in-progress game and blocks further moves", () => {
    const abandoned = game.abandon(game.start([alice, bob]));
    expect(abandoned.status).toBe("ABANDONED");
    expect(game.applyAction(abandoned, "alice", { add: 1 })).toMatchObject({
      ok: false,
      error: { code: "GAME_NOT_IN_PROGRESS" },
    });
  });

  it("does not abandon a completed game", () => {
    const finished = play(game.start([alice, bob]), [
      ["alice", { add: 0 }],
      ["bob", { add: 0 }],
    ]);
    expect(game.abandon(finished)).toBe(finished);
  });

  it("alternates the starting player on rematch", () => {
    const first = game.start([alice, bob]);
    const second = game.rematch(first);
    const third = game.rematch(second);

    expect(second.status).toBe("IN_PROGRESS");
    expect(second.state.total).toBe(0);
    expect(game.getCurrentTurn(second)).toBe("bob");
    expect(game.getCurrentTurn(third)).toBe("alice");
  });
});

describe("TwoPlayerTurnBasedGame helpers", () => {
  it("finds the opponent and seat", () => {
    const { players } = game.start([alice, bob]);
    expect(game.getOpponentId(players, "alice")).toBe("bob");
    expect(game.getOpponentId(players, "bob")).toBe("alice");
    expect(game.getSeat(players, "bob")).toBe(1);
    expect(() => game.getOpponentId(players, "mallory")).toThrow(GameRuleError);
  });
});

describe("isState", () => {
  it("accepts valid state and rejects malformed data", () => {
    expect(game.isState(game.start([alice, bob]).state)).toBe(true);
    expect(game.isState({ total: "3" })).toBe(false);
    expect(game.isState(null)).toBe(false);
  });
});
