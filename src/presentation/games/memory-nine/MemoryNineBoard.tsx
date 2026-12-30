import { useEffect, useState } from "react";
import type { MemoryNineAction } from "@/domain/games/memory-nine/MemoryNineAction";
import { CELL_COUNT, type MemoryNineMiss, type MemoryNineState } from "@/domain/games/memory-nine/MemoryNineState";
import type { GameBoardProps } from "../types";

/** How long a miss stays visible (to both players) before the boxes flip back. */
const MISS_DISPLAY_MS = 1500;

type Face = "hidden" | "found" | "miss";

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

  let caption: { text: string; className: string } | null = null;
  if (miss) {
    caption = { text: `Miss! That was ${state.layout[miss.cellIndex]}.`, className: "text-rose-300" };
  } else if (isCompleted) {
    caption = { text: "All nine found!", className: "text-emerald-300" };
  } else if (status === "IN_PROGRESS") {
    caption = actingPlayerId
      ? { text: `Find ${target}`, className: "text-white" }
      : { text: `${currentName ?? "They"} is looking for ${target}`, className: "text-slate-300" };
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-col items-center gap-3">
        <p aria-live="polite" className={`h-8 text-2xl font-black ${caption?.className ?? ""}`}>
          {caption?.text}
        </p>
        <ol aria-label={`${progress} of ${CELL_COUNT} found this turn`} className="flex w-full gap-1.5">
          {faces.map((_, index) => (
            <li
              key={index}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                index < progress ? (isCompleted ? "bg-emerald-400" : miss ? "bg-rose-400" : "bg-cyan-400") : "bg-white/10"
              }`}
            />
          ))}
        </ol>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {faces.map((face, cell) => (
          <Box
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

interface BoxProps {
  cell: number;
  face: Face;
  /** Only provided once the box is face up, so hidden numbers never reach the DOM. */
  number: number | null;
  isCompleted: boolean;
  disabled: boolean;
  onPick: () => void;
}

function Box({ cell, face, number, isCompleted, disabled, onPick }: BoxProps) {
  const frontColor =
    face === "miss"
      ? "bg-rose-500 text-white shadow-rose-500/30"
      : isCompleted
        ? "bg-emerald-400 text-slate-950 shadow-emerald-400/30"
        : "bg-cyan-400 text-slate-950 shadow-cyan-400/30";

  return (
    <button
      type="button"
      onClick={onPick}
      disabled={disabled}
      aria-label={number === null ? `Box ${cell + 1}, hidden` : `Box ${cell + 1}, number ${number}`}
      className={`group relative aspect-square perspective-[800px] outline-none select-none enabled:active:scale-95 ${
        face === "miss" ? "animate-shake" : ""
      } transition-transform motion-reduce:animate-none`}
    >
      <span
        className={`absolute inset-0 transition-transform duration-500 ease-out transform-3d motion-reduce:transition-none ${
          face === "hidden" ? "" : "rotate-y-180"
        }`}
      >
        {/* Back: face-down box */}
        <span className="absolute inset-0 grid place-items-center rounded-2xl bg-linear-to-br from-slate-700 to-slate-800 shadow-lg ring-1 ring-white/10 backface-hidden group-enabled:group-hover:from-slate-600 group-focus-visible:ring-2 group-focus-visible:ring-cyan-300">
          <span aria-hidden className="size-3 rounded-full bg-white/15" />
        </span>
        {/* Front: the number */}
        <span
          className={`absolute inset-0 grid rotate-y-180 place-items-center rounded-2xl text-5xl font-black shadow-lg backface-hidden ${frontColor}`}
        >
          {number}
        </span>
      </span>
    </button>
  );
}
