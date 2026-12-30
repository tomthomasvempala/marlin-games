import { MemoryNine } from "@/domain/games/memory-nine/MemoryNine";
import { defineGameModule } from "../types";
import { MemoryNineBoard } from "./MemoryNineBoard";

export const memoryNineModule = defineGameModule({
  game: new MemoryNine(),
  title: "Memory Nine",
  description: "Find the numbers one to nine, in order.",
  howToPlay: [
    "Nine tiles lie face down, hiding the numbers 1 to 9.",
    "On your turn, turn tiles over seeking 1, then 2, then 3… Each true find lets you continue.",
    "Turn a wrong tile and your turn is over. Every tile is turned back down.",
    "The numbers keep their places all game, so remember what you and your rival uncover.",
    "The first to find all nine in order, in a single turn, is victorious.",
  ],
  Board: MemoryNineBoard,
});
