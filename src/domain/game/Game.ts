import type { Player, PlayerId } from "../player/Player";
import {
  GameRuleError,
  invalid,
  type ActionOutcome,
  type ActionValidation,
} from "./GameErrors";
import type { GameResult } from "./GameResult";
import type { GameSnapshot } from "./GameSnapshot";

export interface StartOptions {
  /** Requested first player for games that have one. Ignored otherwise. */
  readonly startingPlayerId?: PlayerId;
}

/**
 * Root abstraction for every game.
 *
 * A `Game` is a stateless *definition* of rules: one instance is shared by
 * every session of that game, so it must never hold per-match state. Every
 * operation takes the current `GameSnapshot` and returns a new one. This
 * keeps transitions pure, which lets the same rules run against React state
 * offline and inside a Firebase transaction online.
 *
 * It makes no assumptions about turn order or player count; see
 * `TurnBasedGame` and `TwoPlayerTurnBasedGame` for those constraints.
 */
export abstract class Game<TState, TAction> {
  /** Stable identifier persisted with sessions, e.g. `"tic-tac-toe"`. */
  abstract readonly gameType: string;
  abstract readonly minPlayers: number;
  abstract readonly maxPlayers: number;

  /** Creates a new in-progress match for the given participants. */
  start(players: readonly Player[], options: StartOptions = {}): GameSnapshot<TState> {
    this.assertValidPlayers(players);
    const roster = Object.freeze([...players]);
    return {
      players: roster,
      state: this.createInitialState(roster, options),
      status: "IN_PROGRESS",
      result: null,
    };
  }

  /** Starts a fresh match with the same participants. */
  rematch(previous: GameSnapshot<TState>): GameSnapshot<TState> {
    return this.start(previous.players);
  }

  /**
   * Checks lifecycle and participation, then delegates to the game's rules.
   * Subclasses add constraints (such as turn order) by overriding
   * `validateParticipantAction`.
   */
  validateAction(
    snapshot: GameSnapshot<TState>,
    playerId: PlayerId,
    action: TAction,
  ): ActionValidation {
    if (snapshot.status !== "IN_PROGRESS") {
      return invalid("GAME_NOT_IN_PROGRESS", "This game is not in progress.");
    }
    if (!this.isParticipant(snapshot, playerId)) {
      return invalid("UNKNOWN_PLAYER", "You are not a player in this game.");
    }
    return this.validateParticipantAction(snapshot, playerId, action);
  }

  /**
   * Validates and applies an action as a single transition, then resolves
   * game over. Returns an error instead of throwing for invalid actions.
   */
  applyAction(
    snapshot: GameSnapshot<TState>,
    playerId: PlayerId,
    action: TAction,
  ): ActionOutcome<TState> {
    const validation = this.validateAction(snapshot, playerId, action);
    if (!validation.valid) return { ok: false, error: validation.error };

    const nextState = this.applyRules(snapshot.state, playerId, action, snapshot.players);
    const result = this.checkGameOver(nextState, snapshot.players);

    if (result) {
      return {
        ok: true,
        snapshot: { ...snapshot, state: nextState, status: "COMPLETED", result: Object.freeze(result) },
      };
    }

    return {
      ok: true,
      snapshot: {
        ...snapshot,
        state: this.afterAction(snapshot.state, nextState, playerId, action, snapshot.players),
      },
    };
  }

  /** Marks an in-progress match as abandoned. Completed matches are unchanged. */
  abandon(snapshot: GameSnapshot<TState>): GameSnapshot<TState> {
    if (snapshot.status !== "IN_PROGRESS") return snapshot;
    return { ...snapshot, status: "ABANDONED" };
  }

  /** Players allowed to act right now. Everyone, unless a subclass restricts it. */
  getActivePlayerIds(snapshot: GameSnapshot<TState>): PlayerId[] {
    if (snapshot.status !== "IN_PROGRESS") return [];
    return snapshot.players.map((player) => player.id);
  }

  isParticipant(snapshot: GameSnapshot<TState>, playerId: PlayerId): boolean {
    return snapshot.players.some((player) => player.id === playerId);
  }

  /**
   * Structural check for state loaded from untrusted storage (e.g. Firebase).
   * Implementations should verify shape and value ranges.
   */
  abstract isState(value: unknown): value is TState;

  /** Returns the result once the game has reached a terminal state. */
  abstract checkGameOver(state: TState, players: readonly Player[]): GameResult | null;

  protected abstract createInitialState(players: readonly Player[], options: StartOptions): TState;

  /** Game-specific legality of an action (turn order is handled by subclasses). */
  protected abstract validateRules(
    state: TState,
    playerId: PlayerId,
    action: TAction,
    players: readonly Player[],
  ): ActionValidation;

  /** Produces the next state for an already validated action. Must be pure. */
  protected abstract applyRules(
    state: TState,
    playerId: PlayerId,
    action: TAction,
    players: readonly Player[],
  ): TState;

  protected validateParticipantAction(
    snapshot: GameSnapshot<TState>,
    playerId: PlayerId,
    action: TAction,
  ): ActionValidation {
    return this.validateRules(snapshot.state, playerId, action, snapshot.players);
  }

  /** Hook run after a successful, non-terminal action (e.g. advance the turn). */
  protected afterAction(
    _previous: TState,
    next: TState,
    _playerId: PlayerId,
    _action: TAction,
    _players: readonly Player[],
  ): TState {
    return next;
  }

  protected assertValidPlayers(players: readonly Player[]): void {
    if (players.length < this.minPlayers || players.length > this.maxPlayers) {
      const expected =
        this.minPlayers === this.maxPlayers
          ? `${this.minPlayers}`
          : `${this.minPlayers}-${this.maxPlayers}`;
      throw new GameRuleError(
        "INVALID_PLAYER_COUNT",
        `${this.gameType} needs ${expected} players, got ${players.length}.`,
      );
    }
    const ids = new Set(players.map((player) => player.id));
    if (ids.size !== players.length) {
      throw new GameRuleError("DUPLICATE_PLAYER", "Each player must have a unique id.");
    }
  }
}

/** Any game, for heterogeneous collections such as the game registry. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyGame = Game<any, any>;
