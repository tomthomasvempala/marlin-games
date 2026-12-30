import { Link, useParams } from "react-router";
import { isOnlineConfigured } from "@/infrastructure/firebase/config";
import { GameIcon } from "../components/GameIcon";
import { PageLayout } from "../components/PageLayout";
import { findGameModule, supportsOnlinePlay } from "../games/registry";
import { NotFoundPage } from "./NotFoundPage";

interface ModeOptionProps {
  to: string;
  icon: string;
  title: string;
  description: string;
  disabledReason?: string;
}

function ModeOption({ to, icon, title, description, disabledReason }: ModeOptionProps) {
  const content = (
    <>
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/8 text-2xl">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-white">{title}</span>
        <span className="block text-sm text-slate-400">{disabledReason ?? description}</span>
      </span>
    </>
  );

  const classes = "flex items-center gap-4 rounded-3xl bg-white/5 p-4 ring-1 ring-white/10";

  if (disabledReason) {
    return (
      <div aria-disabled className={`${classes} opacity-50`}>
        {content}
      </div>
    );
  }

  return (
    <Link to={to} className={`${classes} transition hover:bg-white/8 active:scale-[0.99]`}>
      {content}
      <span aria-hidden className="text-2xl text-slate-500">
        ›
      </span>
    </Link>
  );
}

/** Game landing page: choose offline (pass & play) or online. */
export function GamePage() {
  const { gameType } = useParams();
  const module = findGameModule(gameType);
  if (!module) return <NotFoundPage message="We couldn't find that game." />;

  const onlineDisabledReason = !isOnlineConfigured
    ? "Online play isn't set up on this site yet."
    : !supportsOnlinePlay(module)
      ? "This game can't be played online yet."
      : undefined;

  return (
    <PageLayout title={module.title} backTo="/">
      <section className="flex flex-col items-center gap-3 pt-2 text-center">
        <GameIcon module={module} size="lg" />
        <h1 className="text-3xl font-black tracking-tight">{module.title}</h1>
        <p className="text-slate-400">{module.description}</p>
      </section>

      {module.howToPlay && module.howToPlay.length > 0 && (
        <section aria-labelledby="rules-heading" className="rounded-3xl bg-white/5 p-5 ring-1 ring-white/10">
          <h2 id="rules-heading" className="text-sm font-semibold tracking-wider text-slate-400 uppercase">
            How to play
          </h2>
          <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm text-slate-200 marker:text-cyan-300">
            {module.howToPlay.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="mode-heading" className="flex flex-col gap-3">
        <h2 id="mode-heading" className="text-sm font-semibold tracking-wider text-slate-400 uppercase">
          How do you want to play?
        </h2>
        <ModeOption
          to={`/play/${module.game.gameType}/offline`}
          icon="📱"
          title="Pass & play"
          description="Take turns on this device."
        />
        <ModeOption
          to={`/play/${module.game.gameType}/online`}
          icon="🌐"
          title="Play online"
          description="Each on your own phone, in a private room."
          disabledReason={onlineDisabledReason}
        />
      </section>

      {isOnlineConfigured && (
        <p className="mt-auto text-center text-sm text-slate-400">
          Have a code?{" "}
          <Link to="/join" className="font-semibold text-cyan-300 hover:underline">
            Join a room
          </Link>
        </p>
      )}
    </PageLayout>
  );
}
