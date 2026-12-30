import { useEffect, useState, type ReactNode } from "react";
import type { MemoryNineAction } from "@/domain/games/memory-nine/MemoryNineAction";
import { CELL_COUNT, type MemoryNineMiss, type MemoryNineState } from "@/domain/games/memory-nine/MemoryNineState";
import type { GameBoardProps } from "../types";

/** How long a miss stays visible (to both players) before the tiles flip back. */
const MISS_DISPLAY_MS = 1500;

type Face = "hidden" | "found" | "miss";

function Numeral({ value }: { value: number | undefined }) {
  return <span className="numeral text-[1.15em]">{value}</span>;
}

/**
 * Shows each *new* miss for a moment, then clears it. A miss that already
 * happened before this board mounted (e.g. after a reload) is not replayed.
 */
function useMissFlash(state: MemoryNineState): MemoryNineMiss | null {
  const [seenMissCount, setSeenMissCount] = useState(state.missCount);
  const [flash, setFlash] = useState<MemoryNineMiss | null>(null);

  if (state.missCount !== seenMissCount) {
    setSeenMissCount(state.missCount);
    setFlash(state.missCount > seenMissCount ? state.lastMiss : null);
  }

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), MISS_DISPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [flash]);

  return flash;
}

export function MemoryNineBoard({
  snapshot,
  actingPlayerId,
  disabled,
  onAction,
}: GameBoardProps<MemoryNineState, MemoryNineAction>) {
  const { state, status, players } = snapshot;
  const miss = useMissFlash(state);

  const faces: Face[] = Array.from({ length: CELL_COUNT }, () => "hidden");
  for (const cell of miss ? miss.revealedCells : state.revealed) faces[cell] = "found";
  if (miss) faces[miss.cellIndex] = "miss";

  const isCompleted = status === "COMPLETED";
  const isLocked = disabled || miss !== null || status !== "IN_PROGRESS";
  const progress = miss ? miss.revealedCells.length : state.revealed.length;
  const target = state.revealed.length + 1;
  const currentName = players.find((player) => player.id === state.currentTurnPlayerId)?.displayName;

  let caption: { text: ReactNode; className: string } | null = null;
  if (miss) {
    caption = {
      text: <>Alas! That was <Numeral value={state.layout[miss.cellIndex]} />.</>,
      className: "text-blood-600",
    };
  } else if (isCompleted) {
    caption = { text: "All nine are found!", className: "text-forest-700" };
  } else if (status === "IN_PROGRESS") {
    caption = actingPlayerId
      ? { text: <>Seek the <Numeral value={target} /></>, className: "text-ink-900" }
      : {
          text: <>{currentName ?? "They"} seeks the <Numeral value={target} /></>,
          className: "text-ink-500 italic",
        };
  }

  const pipColor = isCompleted ? "bg-forest-500" : miss ? "bg-blood-500" : "bg-gold-500";

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-col items-center gap-3">
        <p aria-live="polite" className={`h-8 font-display text-2xl font-semibold ${caption?.className ?? ""}`}>
          {caption?.text}
        </p>
        <ol aria-label={`${progress} of ${CELL_COUNT} found this turn`} className="flex items-center gap-3">
          {faces.map((_, index) => (
            <li
              key={index}
              className={`size-2.5 rotate-45 border border-ink-700/50 transition-colors duration-300 ${
                index < progress ? pipColor : "bg-transparent"
              }`}
            />
          ))}
        </ol>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {faces.map((face, cell) => (
          <Tile
            key={cell}
            cell={cell}
            face={face}
            number={face === "hidden" ? null : (state.layout[cell] ?? null)}
            isCompleted={isCompleted}
            disabled={isLocked || face !== "hidden"}
            onPick={() => onAction({ cellIndex: cell })}
          />
        ))}
      </div>
    </div>
  );
}

interface TileProps {
  cell: number;
  face: Face;
  /** Only provided once the tile is face up, so hidden numbers never reach the DOM. */
  number: number | null;
  isCompleted: boolean;
  disabled: boolean;
  onPick: () => void;
}

const tileShadow = "shadow-[0_3px_0_rgb(43_27_16/0.55),0_7px_12px_-5px_rgb(43_27_16/0.6)]";

function Tile({ cell, face, number, isCompleted, disabled, onPick }: TileProps) {
  const front =
    face === "miss"
      ? "border-blood-700 bg-blood-600 text-parchment-50"
      : isCompleted
        ? "border-gold-600 bg-linear-to-br from-gold-300 to-gold-500 text-ink-900"
        : "border-ink-700/50 bg-parchment-50 text-ink-900";

  return (
    <button
      type="button"
      onClick={onPick}
      disabled={disabled}
      aria-label={number === null ? `Tile ${cell + 1}, hidden` : `Tile ${cell + 1}, number ${number}`}
      className={`group relative aspect-square perspective-[800px] outline-none select-none enabled:active:translate-y-0.5 ${
        face === "miss" ? "animate-shake" : ""
      } transition-transform motion-reduce:animate-none`}
    >
      <span
        className={`absolute inset-0 transition-transform duration-500 ease-out transform-3d motion-reduce:transition-none ${
          face === "hidden" ? "" : "rotate-y-180"
        }`}
      >
        {/* Back: a dark oak tile with a gilt frame. */}
        <span
          className={`wood absolute inset-0 grid place-items-center rounded-[4px] border border-[#2a1609] backface-hidden ${tileShadow} group-enabled:group-hover:brightness-115 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-gold-500`}
        >
          <span aria-hidden className="absolute inset-1.5 rounded-[2px] border border-gold-400/35" />
          <span aria-hidden className="size-3 rotate-45 border border-gold-400/70 bg-gold-500/25" />
        </span>
        {/* Front: the numeral. */}
        <span
          className={`absolute inset-0 grid rotate-y-180 place-items-center rounded-[4px] border backface-hidden ${tileShadow} ${front}`}
        >
          <span aria-hidden className="absolute inset-1.5 rounded-[2px] border border-current opacity-20" />
          <span className="numeral text-6xl leading-none">{number}</span>
        </span>
      </span>
    </button>
  );
}
