import { isOnlineConfigured } from "@/infrastructure/firebase/config";
import { ButtonLink } from "../components/Button";
import { GameCard } from "../components/GameCard";
import { Logo } from "../components/Logo";
import { Divider } from "../components/Ornaments";
import { PageLayout } from "../components/PageLayout";
import { gameModules } from "../games/registry";

export function HomePage() {
  return (
    <PageLayout>
      <section className="flex flex-col items-center pt-6 text-center">
        <Logo className="h-20 w-20 drop-shadow-[0_4px_6px_rgb(43_27_16/0.35)]" />
        <h1 className="mt-4 font-decorative text-4xl leading-tight font-bold text-ink-900">Destiny Games</h1>
        <Divider className="mt-3 w-56" />
        <p className="mt-3 max-w-xs text-lg text-ink-700 italic">
          Contests of wit for two players, at one table or across the realm.
        </p>
      </section>

      <section aria-labelledby="games-heading" className="flex flex-col gap-3">
        <h2 id="games-heading" className="smallcaps text-center text-ink-500">
          Choose a game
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
          <div className="panel p-8 text-center">
            <p className="font-display font-semibold">No games yet</p>
            <p className="mt-1 text-ink-700 italic">The first is being carved as we speak.</p>
          </div>
        )}
      </section>

      {isOnlineConfigured && (
        <section className="mt-auto flex flex-col gap-2 pt-4">
          <p className="text-center text-ink-700 italic">Has a friend sent you a code?</p>
          <ButtonLink to="/join" variant="secondary" fullWidth>
            Join a game
          </ButtonLink>
        </section>
      )}
    </PageLayout>
  );
}
