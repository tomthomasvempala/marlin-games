import type { PlayerId } from "../player/Player";

/** Outcome of a completed game. For a draw, `winnerId` is `null`. */
export interface GameResult {
  readonly winnerId: PlayerId | null;
  readonly isDraw: boolean;
}

export function winResult(winnerId: PlayerId): GameResult {
  return Object.freeze({ winnerId, isDraw: false });
}

export function drawResult(): GameResult {
  return Object.freeze({ winnerId: null, isDraw: true });
}

export function isGameResult(value: unknown): value is GameResult {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.isDraw !== "boolean") return false;
  if (candidate.isDraw) return candidate.winnerId === null || candidate.winnerId === undefined;
  return typeof candidate.winnerId === "string";
}
