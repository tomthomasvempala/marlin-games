import type { PlayableSession } from "@/application/session";
import type { Game, Player } from "@/domain";

export type StatusTone = "turn" | "waiting" | "win" | "lose" | "draw" | "neutral";

export interface StatusLine {
  readonly text: string;
  readonly tone: StatusTone;
}

function nameOf(players: readonly Player[], id: string | null | undefined): string {
  return players.find((player) => player.id === id)?.displayName ?? "Someone";
}

/** Human-readable match status, phrased for the viewer's mode. */
export function describeStatus<TState, TAction>(
  game: Game<TState, TAction>,
  session: PlayableSession<TState, TAction>,
): StatusLine {
  const { snapshot, mode, localPlayerIds, actingPlayerId } = session;
  const { players, result, status } = snapshot;

  if (status === "COMPLETED" && result) {
    if (result.isDraw) return { text: "A stalemate", tone: "draw" };
    const winner = nameOf(players, result.winnerId);
    if (mode === "ONLINE") {
      return localPlayerIds.includes(result.winnerId ?? "")
        ? { text: "Victory is yours!", tone: "win" }
        : { text: `${winner} is victorious`, tone: "lose" };
    }
    return { text: `${winner} is victorious!`, tone: "win" };
  }

  if (status === "ABANDONED") return { text: "The game was abandoned", tone: "neutral" };
  if (status !== "IN_PROGRESS") return { text: "Setting the board…", tone: "neutral" };

  const active = game.getActivePlayerIds(snapshot);
  if (mode === "OFFLINE") {
    return active.length === 1
      ? { text: `${nameOf(players, active[0])}'s move`, tone: "turn" }
      : { text: "Make your move", tone: "turn" };
  }

  if (actingPlayerId) return { text: "Your move", tone: "turn" };
  return active.length === 1
    ? { text: `Awaiting ${nameOf(players, active[0])}…`, tone: "waiting" }
    : { text: "Awaiting the other player…", tone: "waiting" };
}
