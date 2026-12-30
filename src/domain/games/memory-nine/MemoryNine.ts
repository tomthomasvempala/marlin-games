import type { StartOptions } from "../../game/Game";
import { illegal, VALID, type ActionValidation } from "../../game/GameErrors";
import { winResult, type GameResult } from "../../game/GameResult";
import { TwoPlayerTurnBasedGame } from "../../game/TwoPlayerTurnBasedGame";
import type { Player, PlayerId } from "../../player/Player";
import type { MemoryNineAction } from "./MemoryNineAction";
import { CELL_COUNT, type MemoryNineMiss, type MemoryNineState } from "./MemoryNineState";

/** Returns a number in [0, 1), like `Math.random`. Injectable for deterministic tests. */
export type RandomSource = () => number;

/**
 * Memory Nine: nine face-down tiles hide the ranks 1-9 (shown to players as
 * the letters A-I). On your turn, flip tiles looking for 1, then 2, then 3…
 * Each correct flip lets you keep going. A wrong flip ends your turn and
 * every tile is hidden again. The first player to reveal all nine in order
 * within a single turn wins.
 *
 * The layout is shuffled once per game, so remembering what you (and your
 * opponent) uncovered is the whole strategy. There are no draws.
 */
export class MemoryNine extends TwoPlayerTurnBasedGame<MemoryNineState, MemoryNineAction> {
  readonly gameType = "memory-nine";
  private readonly random: RandomSource;

  constructor(random: RandomSource = Math.random) {
    super();
    this.random = random;
  }

  /** The number the current player is looking for next. */
  getNextTarget(state: MemoryNineState): number {
    return state.revealed.length + 1;
  }

  isState(value: unknown): value is MemoryNineState {
    if (typeof value !== "object" || value === null) return false;
    const v = value as Record<string, unknown>;
    if (
      typeof v.currentTurnPlayerId !== "string" ||
      typeof v.startingPlayerId !== "string" ||
      !isNonNegativeInteger(v.missCount) ||
      !isLayout(v.layout) ||
      !isCellList(v.revealed)
    ) {
      return false;
    }
    const layout = v.layout;
    // Revealed boxes must be the correct sequence 1, 2, 3… for this layout.
    if (!v.revealed.every((cell, index) => layout[cell] === index + 1)) return false;
    return v.lastMiss === null || isMiss(v.lastMiss);
  }

  checkGameOver(state: MemoryNineState): GameResult | null {
    // The turn doesn't pass on a correct pick, so the current player is the finisher.
    return state.revealed.length === CELL_COUNT ? winResult(state.currentTurnPlayerId) : null;
  }

  protected createInitialState(players: readonly Player[], options: StartOptions): MemoryNineState {
    const startingPlayerId = this.resolveStartingPlayerId(players, options);
    return {
      layout: this.shuffledLayout(),
      revealed: [],
      lastMiss: null,
      missCount: 0,
      currentTurnPlayerId: startingPlayerId,
      startingPlayerId,
    };
  }

  protected validateRules(state: MemoryNineState, _playerId: PlayerId, action: MemoryNineAction): ActionValidation {
    if (!isCellIndex(action.cellIndex)) return illegal("Pick one of the nine boxes.");
    if (state.revealed.includes(action.cellIndex)) return illegal("That box is already open.");
    return VALID;
  }

  protected applyRules(state: MemoryNineState, playerId: PlayerId, action: MemoryNineAction): MemoryNineState {
    if (this.isCorrectPick(state, action.cellIndex)) {
      return { ...state, revealed: [...state.revealed, action.cellIndex] };
    }

    const miss: MemoryNineMiss = {
      playerId,
      cellIndex: action.cellIndex,
      revealedCells: state.revealed,
    };
    return { ...state, revealed: [], lastMiss: miss, missCount: state.missCount + 1 };
  }

  /** Correct picks keep the turn; a miss passes it to the opponent. */
  protected override getNextTurnPlayerId(
    previous: MemoryNineState,
    _next: MemoryNineState,
    playerId: PlayerId,
    action: MemoryNineAction,
    players: readonly Player[],
  ): PlayerId {
    return this.isCorrectPick(previous, action.cellIndex)
      ? playerId
      : this.getOpponentId(players, playerId);
  }

  private isCorrectPick(state: MemoryNineState, cellIndex: number): boolean {
    return state.layout[cellIndex] === this.getNextTarget(state);
  }

  /** Fisher-Yates shuffle of 1-9. */
  private shuffledLayout(): number[] {
    const numbers = Array.from({ length: CELL_COUNT }, (_, index) => index + 1);
    for (let i = numbers.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [numbers[i], numbers[j]] = [numbers[j]!, numbers[i]!];
    }
    return numbers;
  }
}

function isNonNegativeInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isCellIndex(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < CELL_COUNT;
}

function isCellList(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length <= CELL_COUNT &&
    value.every(isCellIndex) &&
    new Set(value).size === value.length
  );
}

function isLayout(value: unknown): value is number[] {
  if (!Array.isArray(value) || value.length !== CELL_COUNT) return false;
  const sorted = [...value].sort((a, b) => a - b);
  return sorted.every((number, index) => number === index + 1);
}

function isMiss(value: unknown): value is MemoryNineMiss {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.playerId === "string" && isCellIndex(v.cellIndex) && isCellList(v.revealedCells);
}
