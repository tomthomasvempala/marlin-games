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

/** Pass-and-play: set up player names, then take turns on one device. */
export function OfflineGamePage() {
  const { gameType } = useParams();
  const module = findGameModule(gameType);
  const [players, setPlayers] = useState<Player[] | null>(null);

  if (!module) return <NotFoundPage message="No such game exists in these lands." />;

  const backTo = `/play/${module.game.gameType}`;

  return (
    <PageLayout title={module.title} backTo={backTo}>
      {players ? (
        <OfflineMatch module={module} players={players} onChangePlayers={() => setPlayers(null)} />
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
  onChangePlayers: () => void;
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
            <Button variant="secondary" onClick={restart} fullWidth>
              Start over
            </Button>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Button variant="ghost" onClick={onChangePlayers}>
              Change players
            </Button>
            <ButtonLink variant="ghost" to="/">
              All games
            </ButtonLink>
          </div>
        </>
      }
    />
  );
}
