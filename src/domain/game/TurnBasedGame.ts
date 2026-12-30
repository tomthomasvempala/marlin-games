import type { Player, PlayerId } from "../player/Player";
import { Game, type StartOptions } from "./Game";
import { GameRuleError, invalid, type ActionValidation } from "./GameErrors";
import type { GameSnapshot } from "./GameSnapshot";

/** State fields every turn-based game must carry. */
export interface TurnBasedState {
  readonly currentTurnPlayerId: PlayerId;
  /** Who moved first this match; used to alternate the starter on rematch. */
  readonly startingPlayerId: PlayerId;
}

/**
 * Adds turn semantics to `Game`: only the current player may act, and the
 * turn advances after each successful, non-terminal action.
 */
export abstract class TurnBasedGame<TState extends TurnBasedState, TAction> extends Game<
  TState,
  TAction
> {
  /** The player whose turn it is, or `null` if the game is not in progress. */
  getCurrentTurn(snapshot: GameSnapshot<TState>): PlayerId | null {
    return snapshot.status === "IN_PROGRESS" ? snapshot.state.currentTurnPlayerId : null;
  }

  override getActivePlayerIds(snapshot: GameSnapshot<TState>): PlayerId[] {
    const current = this.getCurrentTurn(snapshot);
    return current ? [current] : [];
  }

  /** Rematches rotate who starts so the first-move advantage alternates. */
  override rematch(previous: GameSnapshot<TState>): GameSnapshot<TState> {
    return this.start(previous.players, {
      startingPlayerId: this.nextInSeatOrder(previous.players, previous.state.startingPlayerId),
    });
  }

  protected override validateParticipantAction(
    snapshot: GameSnapshot<TState>,
    playerId: PlayerId,
    action: TAction,
  ): ActionValidation {
    if (snapshot.state.currentTurnPlayerId !== playerId) {
      return invalid("NOT_YOUR_TURN", "It is not your turn.");
    }
    return super.validateParticipantAction(snapshot, playerId, action);
  }

  protected override afterAction(
    previous: TState,
    next: TState,
    playerId: PlayerId,
    action: TAction,
    players: readonly Player[],
  ): TState {
    return {
      ...next,
      currentTurnPlayerId: this.getNextTurnPlayerId(previous, next, playerId, action, players),
    };
  }

  /**
   * Who plays next. Defaults to seat order; override for rules such as extra
   * turns (e.g. completing a box in Dots and Boxes).
   */
  protected getNextTurnPlayerId(
    _previous: TState,
    _next: TState,
    playerId: PlayerId,
    _action: TAction,
    players: readonly Player[],
  ): PlayerId {
    return this.nextInSeatOrder(players, playerId);
  }

  /** Resolves the first player for a new match. Call from `createInitialState`. */
  protected resolveStartingPlayerId(players: readonly Player[], options: StartOptions): PlayerId {
    const requested = options.startingPlayerId;
    if (requested !== undefined) {
      if (!players.some((player) => player.id === requested)) {
        throw new GameRuleError("UNKNOWN_PLAYER", "Starting player is not in this game.");
      }
      return requested;
    }
    const first = players[0];
    if (!first) throw new GameRuleError("INVALID_PLAYER_COUNT", "A game needs players.");
    return first.id;
  }

  protected nextInSeatOrder(players: readonly Player[], playerId: PlayerId): PlayerId {
    const index = players.findIndex((player) => player.id === playerId);
    if (index === -1) throw new GameRuleError("UNKNOWN_PLAYER", "Player is not in this game.");
    const next = players[(index + 1) % players.length];
    if (!next) throw new GameRuleError("INVALID_PLAYER_COUNT", "A game needs players.");
    return next.id;
  }
}
