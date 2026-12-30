import { useState, type FormEvent } from "react";
import { useParams } from "react-router";
import { useOfflineSession } from "@/application/offline/useOfflineSession";
import { normalizeDisplayName, MAX_DISPLAY_NAME_LENGTH, type Player } from "@/domain";
import { Button, ButtonLink } from "../components/Button";
import { GameScreen } from "../components/GameScreen";
import { PageLayout } from "../components/PageLayout";
import { TextField } from "../components/TextField";
import { findGameModule } from "../games/registry";
import type { AnyGameModule } from "../games/types";
import { NotFoundPage } from "./NotFoundPage";

/** The lone local player for games that can be played solo. Stable, so the session isn't recreated. */
const SOLO_PLAYERS: readonly Player[] = [{ id: "local-player-1", displayName: "You" }];

/**
 * Pass-and-play: set up player names, then take turns on one device. Games
 * that can be played by one person skip setup and start straight away.
 */
export function OfflineGamePage() {
  const { gameType } = useParams();
  const module = findGameModule(gameType);
  const [players, setPlayers] = useState<readonly Player[] | null>(null);

  if (!module) return <NotFoundPage message="No such game exists in these lands." />;

  const backTo = `/play/${module.game.gameType}`;
  const isSolo = module.game.minPlayers === 1;
  const activePlayers = isSolo ? SOLO_PLAYERS : players;

  return (
    <PageLayout title={module.title} backTo={backTo}>
      {activePlayers ? (
        <OfflineMatch
          module={module}
          players={activePlayers}
          onChangePlayers={isSolo ? undefined : () => setPlayers(null)}
        />
      ) : (
        <PlayerSetup playerCount={module.game.minPlayers} onStart={setPlayers} />
      )}
    </PageLayout>
  );
}

function PlayerSetup({ playerCount, onStart }: { playerCount: number; onStart: (players: Player[]) => void }) {
  const [names, setNames] = useState(() => Array.from({ length: playerCount }, () => ""));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onStart(
      names.map((name, index) => ({
        id: `local-player-${index + 1}`,
        displayName: normalizeDisplayName(name, `Player ${index + 1}`),
      })),
    );
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
      <div>
        <h2 className="font-display text-2xl font-semibold">Who sits at the table?</h2>
        <p className="mt-1 text-ink-700 italic">Names are optional. Pass the device between turns.</p>
      </div>
      {names.map((name, index) => (
        <TextField
          key={index}
          label={`Player ${index + 1}`}
          placeholder={`Player ${index + 1}`}
          value={name}
          maxLength={MAX_DISPLAY_NAME_LENGTH}
          autoComplete="off"
          onChange={(event) =>
            setNames((current) => current.map((value, i) => (i === index ? event.target.value : value)))
          }
        />
      ))}
      <Button type="submit" fullWidth className="mt-auto">
        Begin
      </Button>
    </form>
  );
}

interface OfflineMatchProps {
  module: AnyGameModule;
  players: readonly Player[];
  /** Omitted for solo games, where there's nobody to change. */
  onChangePlayers?: () => void;
}

function OfflineMatch({ module, players, onChangePlayers }: OfflineMatchProps) {
  const { session, restart } = useOfflineSession(module.game, players);
  const isOver = session.snapshot.status !== "IN_PROGRESS";

  return (
    <GameScreen
      module={module}
      session={session}
      actions={
        <>
          {isOver ? (
            <Button onClick={restart} fullWidth>
              Another round
            </Button>
          ) : (
            module.restartable !== false && (
              <Button variant="secondary" onClick={restart} fullWidth>
                Start over
              </Button>
            )
          )}
          <div className={`grid gap-3 ${onChangePlayers ? "grid-cols-2" : "grid-cols-1"}`}>
            {onChangePlayers && (
              <Button variant="ghost" onClick={onChangePlayers}>
                Change players
              </Button>
            )}
            <ButtonLink variant="ghost" to="/">
              All games
            </ButtonLink>
          </div>
        </>
      }
    />
  );
}
