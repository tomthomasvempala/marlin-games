import { memoryNineModule } from "./memory-nine";
import { ticTacDrawModule } from "./tic-tac-draw";
import type { AnyGameModule } from "./types";

/**
 * All playable games, in display order. Add a game by creating its rules in
 * `src/domain/games/<game>/`, its UI in `src/presentation/games/<game>/`,
 * and registering the module here.
 */
export const gameModules: readonly AnyGameModule[] = [memoryNineModule, ticTacDrawModule];

export function findGameModule(gameType: string | undefined): AnyGameModule | undefined {
  return gameModules.find((module) => module.game.gameType === gameType);
}

/** Online rooms have exactly two seats. */
export function supportsOnlinePlay(module: AnyGameModule): boolean {
  return module.game.minPlayers <= 2 && module.game.maxPlayers >= 2;
}
