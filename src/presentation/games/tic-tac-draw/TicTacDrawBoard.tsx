import { useRef, useState, type PointerEvent } from "react";
import type { PlayerId } from "@/domain";
import type { TicTacDrawAction } from "@/domain/games/tic-tac-draw/TicTacDrawAction";
import { CANVAS_SIZE, MAX_STROKES, type Stroke, type TicTacDrawState } from "@/domain/games/tic-tac-draw/TicTacDrawState";
import { Button } from "../../components/Button";
import type { GameBoardProps } from "../types";
import { flatten, simplifyStroke, strokePath, type Point } from "./strokes";

/** Ink per seat, matching the players' shields. */
const INKS = ["var(--color-blood-600)", "var(--color-royal-700)"];

/** A slightly wavering, hand-inked grid. */
const GRID_LINES = [
  "M337 48 C 330 300, 345 650, 333 952",
  "M668 44 C 676 320, 659 655, 671 956",
  "M46 336 C 300 329, 652 345, 956 332",
  "M42 665 C 330 673, 641 656, 958 668",
];

function newStrokeId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(36).padStart(2, "0")).join("");
}

export function TicTacDrawBoard({
  snapshot,
  actingPlayerId,
  localPlayerIds,
  isPending,
  onAction,
}: GameBoardProps<TicTacDrawState, TicTacDrawAction>) {
  const { state, players, status } = snapshot;
  const everyoneLocal = players.every((player) => localPlayerIds.includes(player.id));

  // At one table, the players take the quill in turn via the "Drawing as" switch.
  const [chosenDrawerId, setChosenDrawerId] = useState<PlayerId | null>(null);
  const drawerId = everyoneLocal ? (chosenDrawerId ?? players[0]?.id ?? null) : actingPlayerId;

  const isFull = state.strokes.length >= MAX_STROKES;
  const canDraw = status === "IN_PROGRESS" && drawerId !== null && !isFull;

  const inkFor = (playerId: PlayerId) => {
    const seat = players.findIndex((player) => player.id === playerId);
    return INKS[Math.max(0, seat) % INKS.length];
  };

  // The line being drawn right now. Kept in a ref for pointer handlers and in
  // state for rendering.
  const draftRef = useRef<Point[] | null>(null);
  const pointerRef = useRef<number | null>(null);
  const [draft, setDraft] = useState<Point[] | null>(null);

  // Finished lines still being saved, shown so they don't flicker away. Once
  // nothing is pending, any line that didn't make it has failed and is dropped.
  const [pendingStrokes, setPendingStrokes] = useState<Stroke[]>([]);
  if (!isPending && pendingStrokes.length > 0) setPendingStrokes([]);
  const committedIds = new Set(state.strokes.map((stroke) => stroke.id));
  const visiblePending = pendingStrokes.filter((stroke) => !committedIds.has(stroke.id));

  const toPoints = (event: PointerEvent<SVGSVGElement>): Point[] => {
    const rect = event.currentTarget.getBoundingClientRect();
    const samples = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const events = samples.length > 0 ? samples : [event.nativeEvent];
    return events.map((e) => ({
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE,
    }));
  };

  const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (!canDraw || pointerRef.current !== null || event.button > 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerRef.current = event.pointerId;
    draftRef.current = toPoints(event).slice(-1);
    setDraft(draftRef.current);
  };

  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerId !== pointerRef.current || !draftRef.current) return;
    draftRef.current = [...draftRef.current, ...toPoints(event)];
    setDraft(draftRef.current);
  };

  const finishStroke = (event: PointerEvent<SVGSVGElement>, keep: boolean) => {
    if (event.pointerId !== pointerRef.current) return;
    const raw = draftRef.current;
    pointerRef.current = null;
    draftRef.current = null;
    setDraft(null);
    if (!keep || !raw || !drawerId) return;

    const stroke = { id: newStrokeId(), points: simplifyStroke(raw) };
    if (stroke.points.length === 0) return;
    setPendingStrokes((current) => [...current, { ...stroke, playerId: drawerId }]);
    onAction({ type: "draw", stroke }, drawerId);
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="panel overflow-hidden p-1.5">
        <svg
          viewBox={`0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}`}
          role="img"
          aria-label={`Tic-tac-toe drawing board with ${state.strokes.length} lines`}
          className={`block aspect-square w-full touch-none select-none ${canDraw ? "cursor-crosshair" : "cursor-default"}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(event) => finishStroke(event, true)}
          onPointerCancel={(event) => finishStroke(event, false)}
        >
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {GRID_LINES.map((d) => (
              <path key={d} d={d} stroke="var(--color-ink-700)" strokeOpacity={0.8} strokeWidth={9} />
            ))}
            {[...state.strokes, ...visiblePending].map((stroke) => (
              <path key={stroke.id} d={strokePath(stroke.points)} stroke={inkFor(stroke.playerId)} strokeWidth={14} />
            ))}
            {draft && drawerId && (
              <path d={strokePath(flatten(draft))} stroke={inkFor(drawerId)} strokeWidth={14} />
            )}
          </g>
        </svg>
      </div>

      {isFull && status === "IN_PROGRESS" && (
        <p className="text-center text-blood-700 italic">The board is full. Clear it to keep drawing.</p>
      )}

      {status === "IN_PROGRESS" && everyoneLocal && (
        <div className="flex flex-col gap-3">
          {players.length > 1 && (
            <div role="radiogroup" aria-label="Drawing as" className="flex items-center justify-center gap-2">
              <span className="smallcaps text-ink-500">Drawing as</span>
              {players.map((player) => {
                const selected = player.id === drawerId;
                return (
                  <button
                    key={player.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setChosenDrawerId(player.id)}
                    className={`flex items-center gap-2 rounded-[3px] border px-3 py-1.5 font-display text-sm font-semibold transition ${
                      selected ? "border-ink-700 bg-parchment-50 shadow-sm" : "border-transparent text-ink-500 hover:text-ink-900"
                    }`}
                  >
                    <span aria-hidden className="size-2.5 rotate-45" style={{ backgroundColor: inkFor(player.id) }} />
                    {player.displayName}
                  </button>
                );
              })}
            </div>
          )}
          <Button
            variant="secondary"
            fullWidth
            disabled={state.strokes.length === 0}
            onClick={() => {
              // Everyone is at this device, so one tap is everyone agreeing.
              for (const player of players) {
                if (!state.clearVotes.includes(player.id)) onAction({ type: "clear" }, player.id);
              }
            }}
          >
            Clear the board
          </Button>
        </div>
      )}

      {status === "IN_PROGRESS" && !everyoneLocal && actingPlayerId && (
        <ClearRequest state={state} players={players} me={actingPlayerId} onAction={onAction} />
      )}
    </div>
  );
}

interface ClearRequestProps {
  state: TicTacDrawState;
  players: GameBoardProps<TicTacDrawState, TicTacDrawAction>["snapshot"]["players"];
  me: PlayerId;
  onAction: (action: TicTacDrawAction) => void;
}

/** Online clearing: one player asks, the other agrees, then the board wipes. */
function ClearRequest({ state, players, me, onAction }: ClearRequestProps) {
  const iAsked = state.clearVotes.includes(me);
  const other = players.find((player) => player.id !== me);
  const otherAsked = other !== undefined && state.clearVotes.includes(other.id);
  const otherName = other?.displayName ?? "your friend";

  if (otherAsked && !iAsked) {
    return (
      <div className="panel flex flex-col items-center gap-3 p-4 text-center">
        <p className="italic">{otherName} wishes to clear the board.</p>
        <Button fullWidth onClick={() => onAction({ type: "clear" })}>
          Agree and clear
        </Button>
      </div>
    );
  }

  if (iAsked) {
    return (
      <div className="flex flex-col items-center gap-1 text-center">
        <p className="text-ink-700 italic">Waiting for {otherName} to agree…</p>
        <Button variant="ghost" onClick={() => onAction({ type: "cancel-clear" })}>
          Never mind
        </Button>
      </div>
    );
  }

  return (
    <Button variant="secondary" fullWidth disabled={state.strokes.length === 0} onClick={() => onAction({ type: "clear" })}>
      Ask to clear the board
    </Button>
  );
}
