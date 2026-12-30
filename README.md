# Marlin Games

A lightweight, mobile-first collection of two-player mini-games for friends.

- **Pass & play (offline):** take turns on one device.
- **Online (private 1v1):** each player on their own device, joined by a short room code or invite link.

See [`architecture.md`](./architecture.md) and [`domain-model.md`](./domain-model.md) for the design.

## Games

| Game            | Id            | Summary                                                                                                                                                                                                  |
| --------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Memory Nine** | `memory-nine` | 3×3 hidden tiles hold the letters A–I. Flip them in order: a correct flip keeps your turn, a wrong one ends it and hides everything. First to find all nine in a single turn wins. The layout is shuffled once per game. |
| **Tic-Tac-Draw** | `tic-tac-draw` | A shared tic-tac-toe board with no rules: both players draw freely and at the same time, each in their own ink. Clearing the board needs both players to agree. No winner. The first game built on `Game` directly rather than `TurnBasedGame`. |

## Stack

React · TypeScript · Vite · Tailwind CSS · React Router · Firebase (Anonymous Auth + Realtime Database) · Vitest. Hosted as a static site on Cloudflare (Workers static assets).

## Getting started

```sh
npm install
npm run dev
```

Offline play works with no configuration. For online play, see [Online setup](#online-setup).

| Script              | Purpose                                 |
| ------------------- | --------------------------------------- |
| `npm run dev`       | Start the dev server                    |
| `npm run build`     | Type-check and build to `dist/`         |
| `npm run preview`   | Serve the production build locally      |
| `npm test`          | Run unit tests (`npm run test:watch` to watch) |
| `npm run lint`      | ESLint                                  |
| `npm run typecheck` | TypeScript only                         |

## Project structure

```text
src/
├── domain/                 Pure TypeScript rules. No React, Firebase or browser APIs (ESLint-enforced).
│   ├── game/               Game → TurnBasedGame → TwoPlayerTurnBasedGame, GameSession, GameResult, …
│   ├── player/             Player
│   └── games/              Concrete game rules (one folder per game)
├── application/            Session controllers: how actions flow and where state lives
│   ├── session.ts          PlayableSession: the mode-agnostic contract game screens consume
│   ├── offline/            useOfflineSession (in-memory React state)
│   └── online/             Room model + pure transitions, useOnlineRoom, useOnlineGame
├── infrastructure/
│   └── firebase/           Firebase init (lazy), anonymous auth, room repository
├── presentation/
│   ├── games/              GameModule contract, registry, per-game UI
│   ├── components/         Button, GameCard, PlayerBadge, GameScreen, …
│   ├── pages/              Home, Game (mode select), Offline, Create/Join room, Room
│   └── hooks/
├── app/                    Router and app shell
└── main.tsx
```

### Key design decisions

- **Game definitions are stateless; transitions are pure.** A `Game` holds only rules. Every operation takes a `GameSnapshot` and returns a new one (`start`, `applyAction`, `rematch`, `abandon`). This follows the domain-model hierarchy while applying its suggested refinement: validation and application happen in one transition (`applyAction` returns `{ ok, snapshot } | { ok: false, error }`). The same code runs against React state offline and inside a Firebase transaction online.
- **One `GameScreen`, two modes.** Offline and online controllers both produce a `PlayableSession`, so a game's board never knows where state lives.
- **Online state is authoritative in Firebase.** Each move is a Realtime Database transaction that re-runs the game rules against the latest server state, so two near-simultaneous moves can't both succeed.
- **Game state is stored as a JSON string** in the room. Realtime Database drops `null`s and empty arrays, which would corrupt boards like `[null, null, …]`. Rooms are validated on read (`parseRoomRecord`, `game.isState`).
- **Firebase is lazy-loaded.** Only the online pages import it, so offline play stays small.

## Adding a game

1. **Rules:** create `src/domain/games/<game>/` with a class extending `TwoPlayerTurnBasedGame<State, Action>` (or `TurnBasedGame`/`Game`):
   - `gameType`: a stable id, e.g. `"tic-tac-toe"` (lowercase letters, digits and `-`, since the database rules check it).
   - `createInitialState(players, options)`: use `this.resolveStartingPlayerId(players, options)` to set `currentTurnPlayerId` and `startingPlayerId`.
   - `validateRules`, `applyRules`, `checkGameOver`, `isState`.
   - The base classes already handle lifecycle, membership, turn order, turn advancement and rematch alternation. Override `getNextTurnPlayerId` for extra-turn rules.
   - State and actions must be plain JSON data.
2. **Tests:** add `<Game>.test.ts` next to the rules (see `src/domain/game/Game.test.ts` and its `__fixtures__/RaceToTen.ts` for the pattern).
3. **UI:** create `src/presentation/games/<game>/` with a `Board` component taking `GameBoardProps<State, Action>`. Call `onAction(action)` on input, and respect `disabled` / `actingPlayerId`.
4. **Register:** add `defineGameModule({ game, title, description, icon, Board })` to `gameModules` in `src/presentation/games/registry.ts`.

The home list, mode selection, pass-and-play, online rooms, rematch and leave flows then work automatically.

## Online setup

1. Create a Firebase project. Enable **Authentication → Anonymous** and create a **Realtime Database**.
2. Register a web app and copy its config into `.env.local` for development (see `.env.example`). Production builds read `.env.production`.
3. Deploy the security rules: `npx firebase-tools deploy --only database` (after `firebase login` and `firebase use --add`).

### Local emulators

```sh
npx firebase-tools emulators:start   # Auth :9099, Database :9000, UI :4000
```

Set `VITE_FIREBASE_USE_EMULATORS=true` in `.env.local`. You still need placeholder values for the API key, database URL (e.g. `http://127.0.0.1:9000?ns=demo-marlin`) and project id (e.g. `demo-marlin`).

### Room flow

The host creates `rooms/{CODE}` and takes `player1`. The guest opens `/room/CODE` (or enters the code), which claims `player2`. Either client then starts the match in a transaction. Reloading resumes the room, because anonymous auth keeps the same UID on the device.

### Security

`database.rules.json` denies everything by default. It also:

- allows reads only by the two seated players;
- allows creation only of a new room with yourself in seat 1;
- lets a third person claim seat 2 only while the room is `WAITING`, and only as themselves;
- makes `gameType`, `createdAt` and player identities immutable;
- restricts status transitions;
- validates types and sizes and rejects unknown fields.

**Known limitation:** game rules run on the clients. A modified client that is seated in a room could write an illegal (but well-formed) state. That's acceptable for a private game between friends, but it is not cheat-proof. Move the transitions in `src/application/online/room.ts` into a Cloud Function if that ever matters. The same applies to hidden information: in Memory Nine the shuffled layout is part of the shared room state, so a seated player could peek at it with dev tools. Room cleanup (old/abandoned rooms) is not implemented yet. Rooms carry `createdAt`/`updatedAt` for it.

## Deployment (Cloudflare Workers)

The site is a Cloudflare Worker serving the static build, deployed by Workers Builds on every push to `main`.

- **Build command:** `npm run build`. **Deploy command:** `npx wrangler deploy`.
- `wrangler.jsonc` serves `dist/` and falls back to `index.html` for app routes such as `/room/ABC123`. Its `name` must match the Worker's name in the dashboard.
- The production Firebase config is committed in `.env.production`. It's public web config that ships in the bundle anyway; no dashboard variables are needed.
