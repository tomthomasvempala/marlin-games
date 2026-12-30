import type { Player } from "@/domain";

interface PlayerBadgeProps {
  player: Player;
  /** Seat number shown as a small avatar (1-based). */
  seat: number;
  isActive?: boolean;
  isWinner?: boolean;
  isYou?: boolean;
}

const seatColors = ["from-cyan-400 to-sky-500", "from-amber-300 to-orange-500"];

export function PlayerBadge({ player, seat, isActive, isWinner, isYou }: PlayerBadgeProps) {
  return (
    <div
      className={`flex min-w-0 flex-1 items-center gap-2 rounded-2xl p-2 pr-3 ring-1 transition ${
        isActive ? "bg-white/10 ring-cyan-300/60" : "bg-white/5 ring-white/10"
      }`}
    >
      <span
        aria-hidden
        className={`grid size-9 shrink-0 place-items-center rounded-xl bg-linear-to-br text-sm font-bold text-slate-950 ${
          seatColors[(seat - 1) % seatColors.length]
        }`}
      >
        {isWinner ? "👑" : seat}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-white">{player.displayName}</span>
        <span className="block text-xs text-slate-400">
          {isYou ? "You" : `Player ${seat}`}
          {isActive && <span className="text-cyan-300"> · to move</span>}
        </span>
      </span>
    </div>
  );
}
