import { describe, expect, it } from "vitest";
import type { GameSnapshot } from "../../game/GameSnapshot";
import type { Player } from "../../player/Player";
import { MemoryNine, type RandomSource } from "./MemoryNine";
import type { MemoryNineState } from "./MemoryNineState";

const alice: Player = { id: "alice", displayName: "Alice" };
const bob: Player = { id: "bob", displayName: "Bob" };

/** Small deterministic PRNG (mulberry32) so layouts are reproducible. */
function seeded(seed: number): RandomSource {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const game = new MemoryNine(seeded(42));

/** The box hiding `number`. */
function cellOf(snapshot: GameSnapshot<MemoryNineState>, number: number): number {
  return snapshot.state.layout.indexOf(number);
}

/** A box that is *not* the next target and not already open. */
function wrongCell(snapshot: GameSnapshot<MemoryNineState>): number {
  const target = game.getNextTarget(snapshot.state);
  return snapshot.state.layout.findIndex(
    (number, cell) => number !== target && !snapshot.state.revealed.includes(cell),
  );
}

function pick(snapshot: GameSnapshot<MemoryNineState>, playerId: string, cellIndex: number) {
  const outcome = game.applyAction(snapshot, playerId, { cellIndex });
  if (!outcome.ok) throw new Error(outcome.error.message);
  return outcome.snapshot;
}

function pickNumbers(snapshot: GameSnapshot<MemoryNineState>, playerId: string, numbers: number[]) {
  return numbers.reduce((current, number) => pick(current, playerId, cellOf(current, number)), snapshot);
}

describe("MemoryNine start", () => {
  it("hides a shuffled 1-9 layout with nothing revealed", () => {
    const snapshot = game.start([alice, bob]);
    expect([...snapshot.state.layout].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(snapshot.state.revealed).toEqual([]);
    expect(snapshot.state.lastMiss).toBeNull();
    expect(snapshot.state.missCount).toBe(0);
    expect(game.getCurrentTurn(snapshot)).toBe("alice");
    expect(game.getNextTarget(snapshot.state)).toBe(1);
  });

  it("shuffles a different layout for each new game", () => {
    const shuffling = new MemoryNine(seeded(7));
    const layouts = new Set(
      Array.from({ length: 10 }, () => shuffling.start([alice, bob]).state.layout.join("")),
    );
    expect(layouts.size).toBeGreaterThan(1);
  });

  it("produces every number exactly once regardless of the random source", () => {
    for (const value of [0, 0.5, 0.999999]) {
      const layout = new MemoryNine(() => value).start([alice, bob]).state.layout;
      expect([...layout].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    }
  });
});

describe("MemoryNine turns", () => {
  it("keeps the turn after a correct pick and reveals the box", () => {
    const start = game.start([alice, bob]);
    const after = pick(start, "alice", cellOf(start, 1));

    expect(after.state.revealed).toEqual([cellOf(start, 1)]);
    expect(game.getCurrentTurn(after)).toBe("alice");
    expect(game.getNextTarget(after.state)).toBe(2);
  });

  it("ends the turn on a wrong pick, hides everything and records the miss", () => {
    const start = game.start([alice, bob]);
    const twoFound = pickNumbers(start, "alice", [1, 2]);
    const wrong = wrongCell(twoFound);
    const after = pick(twoFound, "alice", wrong);

    expect(after.state.revealed).toEqual([]);
    expect(game.getCurrentTurn(after)).toBe("bob");
    expect(game.getNextTarget(after.state)).toBe(1);
    expect(after.state.missCount).toBe(1);
    expect(after.state.lastMiss).toEqual({
      playerId: "alice",
      cellIndex: wrong,
      revealedCells: [cellOf(start, 1), cellOf(start, 2)],
    });
    expect(after.status).toBe("IN_PROGRESS");
  });

  it("keeps the same layout across turns so memory pays off", () => {
    const start = game.start([alice, bob]);
    const afterMiss = pick(start, "alice", wrongCell(start));
    expect(afterMiss.state.layout).toEqual(start.state.layout);
  });

  it("rejects opening a box that is already open this turn", () => {
    const start = game.start([alice, bob]);
    const after = pick(start, "alice", cellOf(start, 1));
    const outcome = game.applyAction(after, "alice", { cellIndex: cellOf(start, 1) });
    expect(outcome).toMatchObject({ ok: false, error: { code: "ILLEGAL_ACTION" } });
  });

  it("rejects boxes outside the grid", () => {
    const start = game.start([alice, bob]);
    for (const cellIndex of [-1, 9, 1.5, Number.NaN]) {
      expect(game.applyAction(start, "alice", { cellIndex })).toMatchObject({
        ok: false,
        error: { code: "ILLEGAL_ACTION" },
      });
    }
  });

  it("rejects picks from the player who is not on turn", () => {
    const start = game.start([alice, bob]);
    expect(game.applyAction(start, "bob", { cellIndex: 0 })).toMatchObject({
      ok: false,
      error: { code: "NOT_YOUR_TURN" },
    });
  });

  it("does not mutate the previous snapshot", () => {
    const start = game.start([alice, bob]);
    pick(start, "alice", cellOf(start, 1));
    expect(start.state.revealed).toEqual([]);
  });
});

describe("MemoryNine winning", () => {
  const allNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  it("wins by revealing 1 to 9 in a single turn", () => {
    const finished = pickNumbers(game.start([alice, bob]), "alice", allNumbers);

    expect(finished.status).toBe("COMPLETED");
    expect(finished.result).toEqual({ winnerId: "alice", isDraw: false });
    expect(finished.state.revealed).toHaveLength(9);
    expect(game.applyAction(finished, "bob", { cellIndex: 0 })).toMatchObject({
      ok: false,
      error: { code: "GAME_NOT_IN_PROGRESS" },
    });
  });

  it("lets the second player win after the first player misses", () => {
    const start = game.start([alice, bob]);
    const threeFound = pickNumbers(start, "alice", [1, 2, 3]);
    const afterMiss = pick(threeFound, "alice", wrongCell(threeFound));
    const finished = pickNumbers(afterMiss, "bob", allNumbers);

    expect(finished.result).toEqual({ winnerId: "bob", isDraw: false });
  });

  it("starts a rematch with a fresh shuffle and the other player first", () => {
    const finished = pickNumbers(game.start([alice, bob]), "alice", allNumbers);
    const rematch = game.rematch(finished);

    expect(rematch.status).toBe("IN_PROGRESS");
    expect(game.getCurrentTurn(rematch)).toBe("bob");
    expect(rematch.state.revealed).toEqual([]);
    expect(rematch.state.missCount).toBe(0);
    expect([...rematch.state.layout].sort()).toEqual(allNumbers);
  });
});

describe("MemoryNine isState", () => {
  const valid = game.start([alice, bob]).state;

  it("accepts real states, including mid-turn and after a miss", () => {
    const start = game.start([alice, bob]);
    const midTurn = pickNumbers(start, "alice", [1, 2]);
    const afterMiss = pick(midTurn, "alice", wrongCell(midTurn));

    expect(game.isState(valid)).toBe(true);
    expect(game.isState(midTurn.state)).toBe(true);
    expect(game.isState(afterMiss.state)).toBe(true);
    expect(game.isState(JSON.parse(JSON.stringify(afterMiss.state)))).toBe(true);
  });

  it("rejects malformed or inconsistent data", () => {
    expect(game.isState(null)).toBe(false);
    expect(game.isState({ ...valid, layout: [1, 2, 3] })).toBe(false);
    expect(game.isState({ ...valid, layout: [1, 1, 2, 3, 4, 5, 6, 7, 8] })).toBe(false);
    expect(game.isState({ ...valid, revealed: [9] })).toBe(false);
    // Revealed boxes must hold 1, 2, 3… in order.
    expect(game.isState({ ...valid, revealed: [valid.layout.indexOf(2)] })).toBe(false);
    expect(game.isState({ ...valid, missCount: -1 })).toBe(false);
    expect(game.isState({ ...valid, lastMiss: { playerId: "alice" } })).toBe(false);
  });
});
