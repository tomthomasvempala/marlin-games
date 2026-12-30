import type { ReactNode } from "react";
import { Link, useParams } from "react-router";
import { isOnlineConfigured } from "@/infrastructure/firebase/config";
import { GameIcon } from "../components/GameIcon";
import { ChevronRight, CrossedSwords, Divider, SealedLetter } from "../components/Ornaments";
import { PageLayout } from "../components/PageLayout";
import { findGameModule, supportsOnlinePlay } from "../games/registry";
import { NotFoundPage } from "./NotFoundPage";

interface ModeOptionProps {
  to: string;
  icon: ReactNode;
  title: string;
  description: string;
  disabledReason?: string;
}

function ModeOption({ to, icon, title, description, disabledReason }: ModeOptionProps) {
  const content = (
    <>
      <span className="grid size-12 shrink-0 place-items-center text-ink-700">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-semibold">{title}</span>
        <span className="block text-ink-700 italic">{disabledReason ?? description}</span>
      </span>
    </>
  );

  if (disabledReason) {
    return (
      <div aria-disabled className="panel flex items-center gap-3 p-4 opacity-55">
        {content}
      </div>
    );
  }

  return (
    <Link to={to} className="panel group flex items-center gap-3 p-4 transition hover:brightness-[1.03] active:translate-y-px">
      {content}
      <ChevronRight className="size-5 shrink-0 text-ink-500 transition group-hover:translate-x-0.5" />
    </Link>
  );
}

/** Game landing page: choose offline (pass & play) or online. */
export function GamePage() {
  const { gameType } = useParams();
  const module = findGameModule(gameType);
  if (!module) return <NotFoundPage message="No such game exists in these lands." />;

  const onlineDisabledReason = !isOnlineConfigured
    ? "Online play isn't set up on this site yet."
    : !supportsOnlinePlay(module)
      ? "This game can't be played online yet."
      : undefined;

  return (
    <PageLayout title={module.title} backTo="/">
      <section className="flex flex-col items-center gap-3 text-center">
        <GameIcon module={module} size="lg" />
        <h1 className="mt-1 font-decorative text-3xl font-bold">{module.title}</h1>
        <p className="text-lg text-ink-700 italic">{module.description}</p>
        <Divider className="w-48" />
      </section>

      {module.howToPlay && module.howToPlay.length > 0 && (
        <section aria-labelledby="rules-heading" className="panel p-5">
          <h2 id="rules-heading" className="smallcaps text-center text-ink-500">
            The rules
          </h2>
          <ol className="mt-3 flex list-[upper-roman] flex-col gap-2 pl-8 marker:font-display marker:text-sm marker:text-blood-600">
            {module.howToPlay.map((rule) => (
              <li key={rule} className="pl-1">
                {rule}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="mode-heading" className="flex flex-col gap-3">
        <h2 id="mode-heading" className="smallcaps text-center text-ink-500">
          How will you play?
        </h2>
        <ModeOption
          to={`/play/${module.game.gameType}/offline`}
          icon={<CrossedSwords className="size-9" />}
          title="At one table"
          description={
            module.game.minPlayers === 1 ? "Right here on this device." : "Pass the device between turns."
          }
        />
        <ModeOption
          to={`/play/${module.game.gameType}/online`}
          icon={<SealedLetter className="size-10" />}
          title="Across the realm"
          description="Each on your own device, in a private room."
          disabledReason={onlineDisabledReason}
        />
      </section>

      {isOnlineConfigured && (
        <p className="mt-auto text-center text-ink-700 italic">
          Has a friend sent you a code?{" "}
          <Link to="/join" className="font-display text-sm font-semibold text-blood-600 not-italic hover:underline">
            Join their game
          </Link>
        </p>
      )}
    </PageLayout>
  );
}
