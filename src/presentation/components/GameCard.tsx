import { Link } from "react-router";
import type { AnyGameModule } from "../games/types";
import { GameIcon } from "./GameIcon";

export function GameCard({ module }: { module: AnyGameModule }) {
  return (
    <Link
      to={`/play/${module.game.gameType}`}
      className="group flex items-center gap-4 rounded-3xl bg-white/5 p-4 ring-1 ring-white/10 transition hover:bg-white/8 active:scale-[0.99]"
    >
      <GameIcon module={module} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-white">{module.title}</span>
        <span className="block truncate text-sm text-slate-400">{module.description}</span>
      </span>
      <span aria-hidden className="text-2xl text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-slate-300">
        ›
      </span>
    </Link>
  );
}
