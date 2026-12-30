import { isOnlineConfigured } from "@/infrastructure/firebase/config";
import { ButtonLink } from "../components/Button";
import { GameCard } from "../components/GameCard";
import { PageLayout } from "../components/PageLayout";
import { gameModules } from "../games/registry";

export function HomePage() {
  return (
    <PageLayout>
      <section className="pt-4">
        <h1 className="text-4xl font-black tracking-tight text-white">
          Play together,
          <br />
          <span className="bg-linear-to-r from-cyan-300 to-sky-400 bg-clip-text text-transparent">
            anywhere.
          </span>
        </h1>
        <p className="mt-3 text-slate-400">
          Quick two-player games for you and a friend. Share one phone, or play online in a private
          room.
        </p>
      </section>

      <section aria-labelledby="games-heading" className="flex flex-col gap-3">
        <h2 id="games-heading" className="text-sm font-semibold tracking-wider text-slate-400 uppercase">
          Games
        </h2>
        {gameModules.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {gameModules.map((module) => (
              <li key={module.game.gameType}>
                <GameCard module={module} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-3xl border border-dashed border-white/15 p-8 text-center">
            <p className="text-4xl" aria-hidden>
              🎣
            </p>
            <p className="mt-3 font-semibold text-white">No games yet</p>
            <p className="mt-1 text-sm text-slate-400">The first game is on its way.</p>
          </div>
        )}
      </section>

      {isOnlineConfigured && (
        <section className="mt-auto flex flex-col gap-2 pt-4">
          <p className="text-center text-sm text-slate-400">Got a code from a friend?</p>
          <ButtonLink to="/join" variant="secondary" fullWidth>
            Join a room
          </ButtonLink>
        </section>
      )}
    </PageLayout>
  );
}
