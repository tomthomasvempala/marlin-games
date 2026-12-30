import type { ReactNode } from "react";
import type { PlayableSession } from "@/application/session";
import { describeStatus, type StatusTone } from "../games/status";
import type { GameModule } from "../games/types";
import { Notice } from "./Notice";
import { PlayerBadge } from "./PlayerBadge";

const toneClasses: Record<StatusTone, string> = {
  turn: "text-ink-900",
  waiting: "text-ink-500 italic",
  win: "text-forest-700",
  lose: "text-blood-700",
  draw: "text-gold-600",
  neutral: "text-ink-500",
};

interface GameScreenProps<TState, TAction> {
  module: GameModule<TState, TAction>;
  session: PlayableSession<TState, TAction>;
  /** Extra message above the board (e.g. "Bob left the game"). */
  banner?: ReactNode;
  /** Mode-specific buttons (restart, rematch, leave…). */
  actions?: ReactNode;
}

/**
 * Shared play surface for every game and mode: players, status, the game's
 * board, and mode-specific actions.
 */
export function GameScreen<TState, TAction>({ module, session, banner, actions }: GameScreenProps<TState, TAction>) {
  const { snapshot, localPlayerIds, actingPlayerId } = session;
  const activeIds = module.game.getActivePlayerIds(snapshot);
  const status = module.describeStatus?.(session) ?? describeStatus(module.game, session);
  const { Board } = module;

  return (
    <div className="flex flex-1 flex-col gap-5">
      {snapshot.players.length > 1 && (
        <div className="flex gap-3 pt-2">
          {snapshot.players.map((player, index) => (
            <PlayerBadge
              key={player.id}
              player={player}
              seat={index + 1}
              isActive={activeIds.length < snapshot.players.length && activeIds.includes(player.id)}
              isWinner={snapshot.result?.winnerId === player.id}
              isYou={session.mode === "ONLINE" && localPlayerIds.includes(player.id)}
            />
          ))}
        </div>
      )}

      <p aria-live="polite" className={`text-center font-display text-xl font-semibold ${toneClasses[status.tone]}`}>
        {status.text}
      </p>

      {banner}
      {session.error && (
        <Notice tone="error" onDismiss={session.clearError}>
          {session.error}
        </Notice>
      )}

      <div className="flex flex-1 items-center justify-center">
        <Board
          snapshot={snapshot}
          actingPlayerId={actingPlayerId}
          localPlayerIds={localPlayerIds}
          disabled={session.isPending || actingPlayerId === null}
          isPending={session.isPending}
          onAction={session.submitAction}
        />
      </div>

      {actions && <div className="flex flex-col gap-3">{actions}</div>}
    </div>
  );
}
