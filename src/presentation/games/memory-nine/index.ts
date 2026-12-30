import { MemoryNine } from "@/domain/games/memory-nine/MemoryNine";
import { defineGameModule } from "../types";
import { MemoryNineBoard } from "./MemoryNineBoard";

export const memoryNineModule = defineGameModule({
  game: new MemoryNine(),
  title: "Memory Nine",
  description: "Find 1 to 9 in order. Remember what you've seen.",
  howToPlay: [
    "Nine hidden boxes hold the numbers 1 to 9.",
    "On your turn, flip boxes to find 1, then 2, then 3… Each correct flip lets you keep going.",
    "Flip a wrong box and your turn ends. Every box is hidden again.",
    "The numbers stay in the same place all game, so remember what you and your friend uncover.",
    "First to find all nine in order in a single turn wins.",
  ],
  Board: MemoryNineBoard,
});
