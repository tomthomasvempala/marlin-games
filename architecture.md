# Architecture

## 1. Project overview

A lightweight, mobile-first collection of two-player mini-games for two
friends.

The application supports exactly two play modes:

1.  **Offline (pass and play):** Both players take turns on the same
    device.
2.  **Online (private 1v1):** Each player uses their own device and
    joins the same private game room.

There is no public matchmaking, spectator mode, tournament system, or
requirement to scale to a large user base.

The first game will be Tic-tac-toe. The architecture should make it
straightforward to add more turn-based games later.

## 2. Technology choices

  -----------------------------------------------------------------------
  Concern                 Choice                  Responsibility
  ----------------------- ----------------------- -----------------------
  UI                      React                   Screens and reusable
                                                  components

  Language                TypeScript              Types and application
                                                  logic

  Build tooling           Vite                    Development and
                                                  production builds

  Styling                 Tailwind CSS            Responsive,
                                                  mobile-first UI

  Offline state           React state             In-memory game state on
                                                  one device

  Online synchronization  Firebase Realtime       Shared room state and
                          Database                realtime updates

  Online identity         Firebase Anonymous      Give each device a
                          Authentication          stable Firebase
                                                  identity without a
                                                  sign-up flow

  Hosting                 Cloudflare Pages        Static frontend hosting

  App-like install        PWA (optional for first Home-screen
                          release)                installation
  -----------------------------------------------------------------------

There is no custom application server. Firebase provides the hosted
online data service.

Google Sheets is not part of the gameplay architecture. It can be
considered later for optional statistics or exported game history, but
it is not needed for live games.

## 3. High-level architecture

``` text
                   Mini-games Web App
                    React + TypeScript
                            |
                +-----------+-----------+
                |                       |
           Offline mode              Online mode
                |                       |
        Local React state        Firebase client SDK
                |                       |
        Same-device turns       Firebase Authentication
                                        |
                                Anonymous identity
                                        |
                               Realtime Database
                                        |
                              Shared private room
                              /               \
                         Player 1           Player 2
```

The game rules and UI should not depend on whether a game is offline or
online. The mode-specific layer is responsible for delivering valid
moves and receiving updated state.

## 4. Application structure

Suggested initial structure:

``` text
src/
├── app/
│   ├── App.tsx
│   └── routes.tsx
├── components/
│   ├── Button.tsx
│   ├── GameCard.tsx
│   └── PlayerBadge.tsx
├── games/
│   ├── shared/
│   │   └── types.ts
│   └── tic-tac-toe/
│       ├── logic.ts
│       ├── types.ts
│       ├── TicTacToe.tsx
│       └── index.ts
├── modes/
│   ├── offline/
│   │   └── useOfflineGame.ts
│   └── online/
│       ├── firebase.ts
│       ├── auth.ts
│       ├── rooms.ts
│       └── useOnlineGame.ts
├── pages/
│   ├── HomePage.tsx
│   ├── GamePage.tsx
│   └── JoinRoomPage.tsx
├── hooks/
├── styles/
├── main.tsx
└── vite-env.d.ts
```

Keep the structure small initially. Add abstractions only when a second
game or a real use case requires them.

## 5. Game engine design

Each game owns its rules, state shape, move validation, and winner
detection.

A conceptual interface:

``` ts
type PlayerId = "player1" | "player2";

interface GameDefinition<State, Move> {
  id: string;
  name: string;
  createInitialState(): State;
  isValidMove(state: State, player: PlayerId, move: Move): boolean;
  applyMove(state: State, player: PlayerId, move: Move): State;
  getWinner(state: State): PlayerId | null;
  isGameOver(state: State): boolean;
}
```

Tic-tac-toe implements this contract. Other games can use different
state and move types while following the same overall pattern.

The game logic should be pure TypeScript where practical: - It should
not import React. - It should not call Firebase. - It should not know
whether the game is online or offline. - It should validate whose turn
it is and whether a move is legal.

The UI renders a state and requests a move. The selected mode decides
how that move is processed.

## 6. Offline mode

Offline mode is pass-and-play on one device.

-   Create the initial game state in memory.
-   Player 1 and Player 2 share the device and take turns.
-   Apply moves locally using the game's rules.
-   Show whose turn it is.
-   Detect wins and draws.
-   Provide restart and return-to-menu actions.

No Firebase connection is needed for offline games beyond any app-wide
initialization that is otherwise required.

The first version does not need persistence. Refreshing or closing the
page may end an offline game. Local storage can be added later if
resuming games becomes useful.

## 7. Online mode

### 7.1 Room flow

1.  A player chooses a game and selects **Create room**.
2.  The app creates or reuses a Firebase anonymous-authenticated
    identity.
3.  The app creates a room with a short, random room code.
4.  The creator is assigned `player1`.
5.  The creator shares the code with their friend.
6.  The friend enters the code and joins as `player2`.
7.  The room changes to `playing` once both player slots are occupied.
8.  Both clients subscribe to the room and render the shared game state.
9.  A player submits a move. The move is validated and committed
    atomically.
10. The other client receives the updated state through a realtime
    listener.

Only two player slots exist. A third client must not be able to join as
a player.

### 7.2 Room state

Example conceptual Realtime Database structure:

``` json
{
  "rooms": {
    "ABCD12": {
      "gameId": "tic-tac-toe",
      "status": "waiting",
      "createdAt": 1790000000000,
      "players": {
        "player1": {
          "uid": "firebase-anonymous-uid-1",
          "displayName": "Player 1"
        },
        "player2": null
      },
      "gameState": {
        "board": [null, null, null, null, null, null, null, null, null],
        "currentTurn": "player1",
        "winner": null
      },
      "lastMoveAt": 1790000000000
    }
  }
}
```

This is an illustrative schema. The exact state under `gameState` is
game-specific.

Use a room code as a lookup key, but do not treat possession of the code
alone as sufficient authorization. Firebase Security Rules must verify
the authenticated user's membership in the room.

### 7.3 Move submission and consistency

Do not let clients blindly overwrite the complete room state.

A move should be applied using a Firebase Realtime Database transaction
or an equivalent atomic operation: - Confirm the room is active. -
Confirm the caller is one of the two room members. - Confirm it is that
player's turn. - Confirm the move is legal for the current state. -
Apply the move and update the turn/winner together.

The client should display the state received from Firebase as the
authoritative online state. It may show a temporary pending indicator
while a move is being committed.

For stronger protection against modified clients, enforce critical
validation in trusted server-side code (for example, a small Cloud
Function). Firebase Security Rules can enforce access and structural
constraints, but complex game-rule validation in rules is cumbersome.
For a private prototype, client-side validation plus carefully designed
rules may be an initial step, but it should not be described as
cheat-proof.

### 7.4 Reconnection and disconnects

-   Subscribe to the room while the game screen is open.
-   Reconnect by reading the current room state and resuming the
    listener.
-   Show a connection/reconnecting indicator.
-   Do not automatically declare a winner just because a player
    temporarily disconnects.
-   Provide a deliberate **Leave game** action.
-   Decide later whether to support rematches and abandoned-room
    cleanup.

A room should have a creation timestamp and last-activity timestamp so
old rooms can be cleaned up. Cleanup can be added after the first
playable version.

## 8. Firebase setup and security

Create a Firebase project and enable: - Realtime Database. - Anonymous
Authentication.

The app should initialize Firebase using environment-based
configuration. Firebase web configuration is not a server secret;
database access must be protected by Authentication and Realtime
Database Security Rules.

Security requirements: - Deny access by default. - Require an
authenticated Firebase user. - Allow reads only to the two users
assigned to a room. - Allow writes only to room members and only to the
fields/actions they are permitted to change. - Prevent a third player
from taking a slot. - Prevent a user from changing another player's
identity. - Prevent arbitrary changes to room membership, game ID, or
game status. - Validate expected data types and allowed values.

Do not deploy with open rules such as `".read": true` or
`".write": true`.

For robust move validation, consider a trusted server-side function
before treating online games as secure against cheating.

## 9. Hosting and cost

Deploy the Vite production build as a static site on Cloudflare Pages.

-   Frontend hosting can start on the free plan.
-   Firebase Realtime Database and Authentication have free usage tiers,
    subject to current quotas and limits.
-   No custom domain is required; the provided hosting subdomain is
    sufficient.
-   Monitor Firebase usage and configure billing alerts or safeguards if
    a billing-enabled plan is used.

The target is to run the initial private app at no monthly cost,
provided usage stays within the providers' free allowances. Pricing and
quotas can change, so verify current Firebase limits before launch.

## 10. Implementation milestones

### Milestone 1 --- App shell

-   Set up React, Vite, TypeScript, and Tailwind.
-   Create a mobile-first home screen.
-   Show a game list with Tic-tac-toe as the first game.
-   Add Offline and Online mode selection.

### Milestone 2 --- Tic-tac-toe offline

-   Implement typed game state and pure game rules.
-   Build the board UI.
-   Support alternating turns, win/draw detection, and restart.
-   Test edge cases.

### Milestone 3 --- Online rooms

-   Configure Firebase and anonymous authentication.
-   Implement room creation and joining by code.
-   Enforce the two-player limit.
-   Subscribe to room updates.
-   Submit moves atomically and handle reconnects.
-   Add and test Firebase Security Rules.

### Milestone 4 --- Polish

-   Improve mobile layout and loading/error states.
-   Add rematch and leave-room flows.
-   Add PWA installation support if useful.
-   Deploy to Cloudflare Pages.

### Milestone 5 --- Add more games

-   Implement each new game as its own game definition and UI.
-   Reuse the same offline and online mode infrastructure.
-   Add game-specific tests.

## 11. Non-goals

The initial application does not need: - Public user profiles or
registration. - Public matchmaking. - More than two players per room. -
Chat or voice communication. - Spectators. - Leaderboards or rankings. -
A custom backend server. - A relational database. - Google Sheets for
live game state. - Native Android or iOS applications.

## 12. Key design principles

1.  **One game implementation, two modes.** Game rules should be
    reusable in offline and online play.
2.  **Keep game logic separate from UI and networking.**
3.  **Use Firebase only for online shared state.** Offline play remains
    local.
4.  **Keep the first release deliberately small.** Tic-tac-toe is the
    proof of the architecture.
5.  **Treat online data as untrusted.** Enforce room membership and
    validate moves; do not rely only on the UI.
