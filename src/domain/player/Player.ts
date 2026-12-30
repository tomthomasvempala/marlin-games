/**
 * Stable identity of a participant. Online this maps to a Firebase
 * Anonymous Auth UID; offline it is a locally generated identifier.
 */
export type PlayerId = string;

export interface Player {
  readonly id: PlayerId;
  readonly displayName: string;
}

export const MAX_DISPLAY_NAME_LENGTH = 24;

export function normalizeDisplayName(name: string, fallback: string): string {
  const trimmed = name.trim().replace(/\s+/g, " ").slice(0, MAX_DISPLAY_NAME_LENGTH);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function isPlayer(value: unknown): value is Player {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.length > 0 &&
    typeof candidate.displayName === "string"
  );
}
