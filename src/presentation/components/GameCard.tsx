import { Link } from "react-router";
import type { AnyGameModule } from "../games/types";
import { GameIcon } from "./GameIcon";
import { ChevronRight } from "./Ornaments";

export function GameCard({ module }: { module: AnyGameModule }) {
  return (
    <Link
      to={`/play/${module.game.gameType}`}
      className="panel group flex items-center gap-4 p-4 transition hover:brightness-[1.03] active:translate-y-px"
    >
      <GameIcon module={module} />
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-semibold">{module.title}</span>
        <span className="block text-ink-700 italic">{module.description}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-ink-500 transition group-hover:translate-x-0.5" />
    </Link>
  );
}
