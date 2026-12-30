import type { Player } from "@/domain";
import { Crown, Shield } from "./Ornaments";

interface PlayerBadgeProps {
  player: Player;
  /** Seat number (1-based), shown as a Roman numeral on the player's shield. */
  seat: number;
  isActive?: boolean;
  isWinner?: boolean;
  isYou?: boolean;
}

const seatColors = ["var(--color-blood-600)", "var(--color-royal-700)"];
const numerals = ["I", "II", "III", "IV"];

export function PlayerBadge({ player, seat, isActive, isWinner, isYou }: PlayerBadgeProps) {
  return (
    <div
      className={`panel flex min-w-0 flex-1 items-center gap-2.5 p-2.5 pr-3 transition ${
        isActive ? "outline-2 outline-offset-1 outline-gold-500" : ""
      }`}
    >
      <span className="relative shrink-0">
        {isWinner && <Crown className="absolute -top-3.5 left-1/2 size-5 -translate-x-1/2" />}
        <Shield className="h-10 w-9" fill={seatColors[(seat - 1) % seatColors.length]!} />
        <span
          aria-hidden
          className="absolute inset-0 grid place-items-center pb-1 font-display text-sm font-bold text-gold-300"
        >
          {numerals[seat - 1] ?? seat}
        </span>
      </span>
      <span className="min-w-0">
        <span className="block truncate font-display font-semibold">{player.displayName}</span>
        <span className="block text-sm text-ink-500 italic">
          {isYou ? "You" : `Player ${seat}`}
          {isActive && <span className="text-blood-600 not-italic"> · to move</span>}
        </span>
      </span>
    </div>
  );
}
