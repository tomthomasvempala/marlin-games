import { describe, expect, it } from "vitest";
import type { GameSnapshot } from "../../game/GameSnapshot";
import type { Player } from "../../player/Player";
import { TicTacDraw } from "./TicTacDraw";
import type { TicTacDrawAction } from "./TicTacDrawAction";
import { MAX_POINTS_PER_STROKE, MAX_STROKES, type TicTacDrawState } from "./TicTacDrawState";

const alice: Player = { id: "alice", displayName: "Alice" };
const bob: Player = { id: "bob", displayName: "Bob" };
const game = new TicTacDraw();

function act(snapshot: GameSnapshot<TicTacDrawState>, playerId: string, action: TicTacDrawAction) {
  const outcome = game.applyAction(snapshot, playerId, action);
  if (!outcome.ok) throw new Error(outcome.error.message);
  return outcome.snapshot;
}

function draw(id: string, points: number[] = [100, 100, 200, 200]): TicTacDrawAction {
  return { type: "draw", stroke: { id, points } };
}

describe("TicTacDraw solo", () => {
  it("works as a one-person sketch pad", () => {
    let snapshot = game.start([alice]);
    snapshot = act(snapshot, "alice", draw("a1"));
    expect(snapshot.state.strokes).toHaveLength(1);

    // With nobody else to ask, one request clears straight away.
    snapshot = act(snapshot, "alice", { type: "clear" });
    expect(snapshot.state).toEqual({ strokes: [], clearVotes: [], clearCount: 1 });
  });

  it("allows at most two players", () => {
    expect(() => game.start([])).toThrow();
    expect(() => game.start([alice, bob, { id: "carol", displayName: "Carol" }])).toThrow();
  });
});

describe("TicTacDraw", () => {
  it("starts with an empty board that both players can draw on", () => {
    const start = game.start([alice, bob]);
    expect(start.state).toEqual({ strokes: [], clearVotes: [], clearCount: 0 });
    expect(start.status).toBe("IN_PROGRESS");
    expect(game.getActivePlayerIds(start)).toEqual(["alice", "bob"]);
  });

  it("lets either player draw at any time, in any order", () => {
    let snapshot = game.start([alice, bob]);
    snapshot = act(snapshot, "bob", draw("b1"));
    snapshot = act(snapshot, "bob", draw("b2"));
    snapshot = act(snapshot, "alice", draw("a1", [500, 500]));

    expect(snapshot.state.strokes.map((s) => [s.id, s.playerId])).toEqual([
      ["b1", "bob"],
      ["b2", "bob"],
      ["a1", "alice"],
    ]);
    expect(snapshot.status).toBe("IN_PROGRESS");
    expect(snapshot.result).toBeNull();
  });

  it("rejects strangers", () => {
    const outcome = game.applyAction(game.start([alice, bob]), "mallory", draw("m1"));
    expect(outcome).toMatchObject({ ok: false, error: { code: "UNKNOWN_PLAYER" } });
  });

  it("rejects malformed lines", () => {
    const start = game.start([alice, bob]);
    const bad: TicTacDrawAction[] = [
      draw("x", []),
      draw("x", [1, 2, 3]),
      draw("x", [1, 2.5]),
      draw("x", [-1, 0]),
      draw("x", [0, 1001]),
      draw("x", Array.from({ length: MAX_POINTS_PER_STROKE * 2 + 2 }, () => 5)),
      draw("has space"),
      draw(""),
      { type: "draw" } as unknown as TicTacDrawAction,
      { type: "erase" } as unknown as TicTacDrawAction,
    ];
    for (const action of bad) {
      expect(game.applyAction(start, "alice", action)).toMatchObject({
        ok: false,
        error: { code: "ILLEGAL_ACTION" },
      });
    }
  });

  it("accepts a single dot", () => {
    const snapshot = act(game.start([alice, bob]), "alice", draw("dot", [500, 500]));
    expect(snapshot.state.strokes).toHaveLength(1);
  });

  it("rejects a duplicate line id", () => {
    const snapshot = act(game.start([alice, bob]), "alice", draw("same"));
    expect(game.applyAction(snapshot, "bob", draw("same")).ok).toBe(false);
  });

  it("stops accepting lines when the board is full", () => {
    let snapshot = game.start([alice, bob]);
    for (let i = 0; i < MAX_STROKES; i++) snapshot = act(snapshot, i % 2 ? "bob" : "alice", draw(`s${i}`));
    expect(game.applyAction(snapshot, "alice", draw("one-more"))).toMatchObject({
      ok: false,
      error: { message: "The board is full. Clear it to keep drawing." },
    });
  });

  it("only clears once both players agree", () => {
    let snapshot = act(game.start([alice, bob]), "alice", draw("a1"));

    snapshot = act(snapshot, "alice", { type: "clear" });
    expect(snapshot.state.strokes).toHaveLength(1);
    expect(snapshot.state.clearVotes).toEqual(["alice"]);

    // Drawing still works while a clear is being requested.
    snapshot = act(snapshot, "bob", draw("b1"));

    snapshot = act(snapshot, "bob", { type: "clear" });
    expect(snapshot.state).toEqual({ strokes: [], clearVotes: [], clearCount: 1 });
  });

  it("lets a player withdraw their request to clear", () => {
    let snapshot = act(game.start([alice, bob]), "alice", { type: "clear" });
    snapshot = act(snapshot, "alice", { type: "cancel-clear" });
    expect(snapshot.state.clearVotes).toEqual([]);

    // Bob agreeing now does not clear on its own.
    snapshot = act(snapshot, "bob", { type: "clear" });
    expect(snapshot.state.clearVotes).toEqual(["bob"]);
    expect(snapshot.state.clearCount).toBe(0);
  });

  it("rejects asking twice or cancelling without asking", () => {
    const asked = act(game.start([alice, bob]), "alice", { type: "clear" });
    expect(game.applyAction(asked, "alice", { type: "clear" }).ok).toBe(false);
    expect(game.applyAction(asked, "bob", { type: "cancel-clear" }).ok).toBe(false);
  });

  it("stops accepting lines once abandoned", () => {
    const abandoned = game.abandon(game.start([alice, bob]));
    expect(game.applyAction(abandoned, "alice", draw("late"))).toMatchObject({
      ok: false,
      error: { code: "GAME_NOT_IN_PROGRESS" },
    });
  });

  it("validates stored state", () => {
    let snapshot = act(game.start([alice, bob]), "alice", draw("a1"));
    snapshot = act(snapshot, "bob", { type: "clear" });

    expect(game.isState(JSON.parse(JSON.stringify(snapshot.state)))).toBe(true);
    expect(game.isState(null)).toBe(false);
    expect(game.isState({ strokes: [], clearVotes: [], clearCount: -1 })).toBe(false);
    expect(game.isState({ strokes: [{ id: "x", points: [1, 2] }], clearVotes: [], clearCount: 0 })).toBe(false);
    expect(
      game.isState({ strokes: [{ id: "x", playerId: "a", points: [1, 2, 3] }], clearVotes: [], clearCount: 0 }),
    ).toBe(false);
  });
});
