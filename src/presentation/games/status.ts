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
    if (result.isDraw) return { text: "It's a draw!", tone: "draw" };
    const winner = nameOf(players, result.winnerId);
    if (mode === "ONLINE") {
      return localPlayerIds.includes(result.winnerId ?? "")
        ? { text: "You win! 🎉", tone: "win" }
        : { text: `${winner} wins`, tone: "lose" };
    }
    return { text: `${winner} wins! 🎉`, tone: "win" };
  }

  if (status === "ABANDONED") return { text: "Game ended early", tone: "neutral" };
  if (status !== "IN_PROGRESS") return { text: "Getting ready…", tone: "neutral" };

  const active = game.getActivePlayerIds(snapshot);
  if (mode === "OFFLINE") {
    return active.length === 1
      ? { text: `${nameOf(players, active[0])}'s turn`, tone: "turn" }
      : { text: "Make your move", tone: "turn" };
  }

  if (actingPlayerId) return { text: "Your turn", tone: "turn" };
  return active.length === 1
    ? { text: `Waiting for ${nameOf(players, active[0])}…`, tone: "waiting" }
    : { text: "Waiting for the other player…", tone: "waiting" };
}
