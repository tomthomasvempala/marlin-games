# Domain Model

## 1. Purpose

Define a reusable domain model for a private collection of two-player
games.

The initial games are turn-based (for example, Tic-tac-toe), but the
model should remain extensible to other game styles such as multiplayer,
real-time, or simultaneous-action games.

The model separates: - **Game definition:** Rules and behavior shared by
every instance of a particular game. - **Game session:** One specific
match between participating players. - **Game mode:** How players
participate (offline pass-and-play or online). - **Infrastructure:** How
session state is stored or synchronized.

Game rules must not depend on React, Firebase, or the selected play
mode.

## 2. Design principles

1.  **Generalize from the top.** The base `Game` abstraction must not
    assume turn-based play or exactly two players.
2.  **Add constraints through specialization.** `TurnBasedGame` adds
    turn semantics; `TwoPlayerTurnBasedGame` adds the exactly-two-player
    constraint.
3.  **Keep sessions separate from definitions.** One game definition can
    create many independent sessions.
4.  **Keep modes out of the game hierarchy.** Offline and online are
    session/infrastructure concerns, not game types.
5.  **Use generic state and action types.** Each concrete game defines
    its own state and action shape.
6.  **Keep state serializable.** Session state should be plain
    JSON-compatible data so it can be synchronized through Firebase.
7.  **Keep domain logic independent.** Domain classes should not import
    React, Firebase SDKs, browser APIs, or UI components.

## 3. Game inheritance hierarchy

``` mermaid
classDiagram
    Game <|-- TurnBasedGame
    Game <|-- RealTimeGame
    Game <|-- SimultaneousTurnGame

    TurnBasedGame <|-- TwoPlayerTurnBasedGame
    TurnBasedGame <|-- MultiplayerTurnBasedGame

    TwoPlayerTurnBasedGame <|-- TicTacToe
    TwoPlayerTurnBasedGame <|-- ConnectFour
    TwoPlayerTurnBasedGame <|-- Chess
    TwoPlayerTurnBasedGame <|-- DotsAndBoxes
```

### 3.1 `Game`

The root abstraction for all games.

Responsibilities: - Identify the game type. - Define supported minimum
and maximum player counts. - Initialize a game with participants. -
Expose the current game state and lifecycle status. - Validate and apply
a game action. - Determine whether the game has ended and produce a
result.

It must not assume that actions alternate between players.

### 3.2 `TurnBasedGame`

Specializes `Game` with turn-based behavior.

Responsibilities: - Track the player whose turn it is. - Ensure actions
are submitted by the current player. - Advance the turn after a
successful action. - Define turn-specific lifecycle behavior.

### 3.3 `TwoPlayerTurnBasedGame`

Specializes `TurnBasedGame` for exactly two players.

Responsibilities: - Require exactly two participants before starting. -
Identify the opponent of a given player. - Provide any shared two-player
turn behavior.

### 3.4 Concrete games

Examples: - `TicTacToe` - `ConnectFour` - `Chess` - `DotsAndBoxes`

Each concrete game owns its rules, state representation, action
representation, move validation, and win/draw detection.

Potential future branches: - `MultiplayerTurnBasedGame` -
`RealTimeGame` - `SimultaneousTurnGame`

These are extension points, not requirements for the first release.

## 4. Core domain concepts

### Player

Represents a participant in a game session.

``` ts
type PlayerId = string;

interface Player {
  id: PlayerId;
  displayName: string;
}
```

`id` is the stable identity used by the domain. In online mode, it can
map to a Firebase Authentication UID. In offline mode, it can be a
locally generated identifier.

### Game status

``` ts
type GameStatus =
  | "WAITING"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "ABANDONED";
```

The lifecycle should be explicit. A game should not accept normal moves
while waiting, completed, or abandoned.

### Game result

``` ts
interface GameResult {
  winnerId: PlayerId | null;
  isDraw: boolean;
}
```

For a draw, `winnerId` is `null` and `isDraw` is `true`. A completed
result should be immutable.

### Game state and action

Each concrete game supplies its own state and action types.

For Tic-tac-toe, for example:

``` ts
type TicTacToeMark = "X" | "O";

interface TicTacToeState {
  board: (TicTacToeMark | null)[];
  currentTurnPlayerId: PlayerId;
  winnerId: PlayerId | null;
  isDraw: boolean;
}

interface TicTacToeAction {
  cellIndex: number;
}
```

The game state should contain the information needed to reconstruct and
display the current match. Avoid storing functions, class instances, or
other non-serializable values in synchronized state.

## 5. Proposed TypeScript abstractions

The following is a conceptual starting point. It establishes the domain
contract; implementation details such as immutable transitions, event
history, and error types can be refined when implementing the first
game.

``` ts
type PlayerId = string;

type GameStatus =
  | "WAITING"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "ABANDONED";

interface Player {
  id: PlayerId;
  displayName: string;
}

interface GameResult {
  winnerId: PlayerId | null;
  isDraw: boolean;
}

abstract class Game<TState, TAction> {
  abstract readonly gameType: string;
  abstract readonly minPlayers: number;
  abstract readonly maxPlayers: number;

  protected state!: TState;
  protected players: Player[] = [];
  protected status: GameStatus = "WAITING";
  protected result: GameResult | null = null;

  abstract initialize(players: Player[]): void;

  abstract validateAction(
    playerId: PlayerId,
    action: TAction
  ): boolean;

  abstract applyAction(
    playerId: PlayerId,
    action: TAction
  ): void;

  abstract checkGameOver(): GameResult | null;

  getState(): TState {
    return this.state;
  }

  getStatus(): GameStatus {
    return this.status;
  }
}

abstract class TurnBasedGame<TState, TAction>
  extends Game<TState, TAction> {

  protected currentTurnPlayerId!: PlayerId;

  getCurrentTurn(): PlayerId {
    return this.currentTurnPlayerId;
  }

  protected abstract advanceTurn(): void;
}

abstract class TwoPlayerTurnBasedGame<TState, TAction>
  extends TurnBasedGame<TState, TAction> {

  readonly minPlayers = 2;
  readonly maxPlayers = 2;

  protected getOpponent(playerId: PlayerId): PlayerId {
    const opponent = this.players.find(
      player => player.id !== playerId
    );

    if (!opponent) {
      throw new Error("Opponent not found");
    }

    return opponent.id;
  }
}
```

### Contract notes

-   `initialize` should validate the participant count and establish the
    initial state.
-   `validateAction` must reject actions from unknown players,
    out-of-turn players, or actions invalid under the game's rules.
-   `applyAction` should only apply valid actions. A future refinement
    may combine validation and application into a single
    result-returning transition method to avoid validation/application
    races.
-   `checkGameOver` determines whether the game has reached a terminal
    state.
-   Turn advancement should happen only after a successful action and
    only when the game has not ended.
-   Avoid exposing mutable internal state directly in the production
    implementation.

## 6. Game definition versus game session

A **game definition** represents reusable rules. A **game session**
represents one match.

For example, the `TicTacToe` definition can be used by many independent
sessions:

``` text
TicTacToe (definition)
    |
    +-- Session A: You vs Friend, offline
    |
    +-- Session B: You vs Friend, online
    |
    +-- Session C: You vs Friend, online
```

A game definition should not hold shared mutable state between sessions.
Each session needs its own state and lifecycle.

## 7. Game session model

``` ts
type GameMode = "OFFLINE" | "ONLINE";

interface GameSession<TState> {
  id: string;
  gameType: string;
  mode: GameMode;

  players: Player[];

  state: TState;
  status: GameStatus;
  result: GameResult | null;

  createdAt: number;
  updatedAt: number;
}
```

The session is the unit of play and synchronization.

-   Offline sessions keep their state in local application memory.
-   Online sessions keep their shared state in Firebase Realtime
    Database.
-   Both use the same game rules and state shape.
-   The mode determines how actions are transported and how state is
    persisted or synchronized.

Do not create separate `OfflineTicTacToe` and `OnlineTicTacToe` game
classes. That would duplicate rules.

## 8. Separation of responsibilities

``` mermaid
flowchart TD
    A[Game definition and rules] --> B[Game session]
    B --> C{Game mode}
    C --> D[Offline session controller]
    C --> E[Online session controller]
    D --> F[Local in-memory state]
    E --> G[Firebase Realtime Database]
    F --> H[Game UI]
    G --> H
```

The concrete game defines what a legal action means. The session
controller handles where an action comes from and where the resulting
state goes.

For online play, Firebase is the synchronization mechanism, not the
owner of game rules. Online writes must be checked for room membership
and valid turn/action. For robust protection against modified clients,
critical game-rule validation should eventually run in trusted
server-side code; Firebase Security Rules alone are not a convenient
place for complex game rules.

## 9. Suggested domain folder structure

``` text
src/
├── domain/
│   ├── game/
│   │   ├── Game.ts
│   │   ├── TurnBasedGame.ts
│   │   ├── TwoPlayerTurnBasedGame.ts
│   │   ├── GameStatus.ts
│   │   ├── GameResult.ts
│   │   └── GameSession.ts
│   ├── player/
│   │   └── Player.ts
│   └── games/
│       └── tic-tac-toe/
│           ├── TicTacToe.ts
│           ├── TicTacToeState.ts
│           └── TicTacToeAction.ts
├── application/
│   ├── offline/
│   └── online/
├── infrastructure/
│   └── firebase/
└── presentation/
    ├── pages/
    └── components/
```

This is a logical separation, not a requirement to create every file
immediately. Start with the abstractions needed for Tic-tac-toe and
extract additional files as the codebase grows.

## 10. Important design considerations

### Inheritance versus composition

Use inheritance for genuine behavioral specializations: - `Game` →
`TurnBasedGame` → `TwoPlayerTurnBasedGame` → `TicTacToe`.

Use composition for match-specific data and infrastructure: - A
`GameSession` has players, state, status, result, and a mode. - An
online session controller uses a Firebase repository. - An offline
session controller uses local memory.

Do not put Firebase references, React state setters, room codes, or
connection status in the base `Game` class.

### Serializable state

Online game state must be JSON-compatible. Use plain objects, arrays,
strings, numbers, booleans, and `null`. Do not serialize class instances
or methods. Reconstruct the appropriate game behavior from `gameType`
and the stored state.

### Atomic state transitions

A move should be treated as a state transition: - Identify the player
and requested action. - Validate the action against the current state. -
Produce the next state. - Determine whether the game is complete. -
Advance the turn if appropriate.

For online play, the transition must be committed atomically against the
latest shared state so two near-simultaneous submissions cannot both
succeed incorrectly.

## 11. Initial implementation scope

For the first release, implement only:

1.  `Game`
2.  `TurnBasedGame`
3.  `TwoPlayerTurnBasedGame`
4.  `Player`
5.  `GameStatus`
6.  `GameResult`
7.  `GameSession`
8.  `TicTacToe` and its state/action types

Do not implement real-time or simultaneous-action branches yet. Keep
them as possible future extensions rather than building speculative
infrastructure.

## 12. Summary

The intended model is:

-   `Game` is the broadest abstraction.
-   `TurnBasedGame` adds turn management.
-   `TwoPlayerTurnBasedGame` enforces exactly two participants.
-   Concrete games implement their own rules and state.
-   `GameSession` represents an actual match.
-   Offline and online are session execution modes, not game subclasses.
-   React and Firebase remain outside the domain layer.

This structure supports the current two-player turn-based games while
leaving a clear path for other game categories later.
