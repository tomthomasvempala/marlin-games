export const GAME_STATUSES = ["WAITING", "IN_PROGRESS", "COMPLETED", "ABANDONED"] as const;

/**
 * Explicit session lifecycle. Normal actions are only accepted while
 * `IN_PROGRESS`.
 */
export type GameStatus = (typeof GAME_STATUSES)[number];

export function isGameStatus(value: unknown): value is GameStatus {
  return typeof value === "string" && (GAME_STATUSES as readonly string[]).includes(value);
}
