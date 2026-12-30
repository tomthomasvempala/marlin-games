# Concrete games (rules only)

Each game lives in its own folder here, e.g. `tic-tac-toe/`:

```text
tic-tac-toe/
├── TicTacToe.ts          # class TicTacToe extends TwoPlayerTurnBasedGame<State, Action>
├── TicTacToeState.ts     # serializable state (must extend TurnBasedState)
├── TicTacToeAction.ts    # serializable action
└── TicTacToe.test.ts     # rule tests
```

Rules must be pure TypeScript: no React, Firebase, or browser APIs
(enforced by ESLint). The matching UI goes in `src/presentation/games/`.
See the README section "Adding a game".
