import { MemoryNine } from "@/domain/games/memory-nine/MemoryNine";
import { defineGameModule } from "../types";
import { MemoryNineBoard } from "./MemoryNineBoard";

export const memoryNineModule = defineGameModule({
  game: new MemoryNine(),
  title: "Memory Nine",
  description: "Find the letters A to I, in order.",
  howToPlay: [
    "Nine tiles lie face down, hiding the letters A to I.",
    "On your turn, turn tiles over seeking A, then B, then C… Each true find lets you continue.",
    "Turn a wrong tile and your turn is over. Every tile is turned back down.",
    "The letters keep their places all game, so remember what you and your rival uncover.",
    "The first to find all nine in order, in a single turn, is victorious.",
  ],
  Board: MemoryNineBoard,
});
