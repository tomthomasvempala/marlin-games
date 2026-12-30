import { TicTacDraw } from "@/domain/games/tic-tac-draw/TicTacDraw";
import { defineGameModule } from "../types";
import { TicTacDrawBoard } from "./TicTacDrawBoard";

export const ticTacDrawModule = defineGameModule({
  game: new TicTacDraw(),
  title: "Tic-Tac-Draw",
  description: "A shared board, two quills, and no rules at all.",
  howToPlay: [
    "A tic-tac-toe board lies between you, and each of you holds a quill.",
    "Draw whatever you like, whenever you like. There are no turns.",
    "Your ink is the colour of your shield.",
    "To wipe the board clean, both of you must agree.",
    "There is no winner, unless you two decide on one.",
    "At one table, it's simply a board to sketch on together.",
  ],
  describeStatus: (session) =>
    session.snapshot.status === "IN_PROGRESS" ? { text: "Draw as you please", tone: "turn" } : null,
  // "Clear the board" already starts afresh, and the game never ends.
  restartable: false,
  Board: TicTacDrawBoard,
});
