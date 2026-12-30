import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { describeError } from "@/application/errors";
import { MAX_DISPLAY_NAME_LENGTH, normalizeDisplayName } from "@/domain";
import { ensureSignedIn } from "@/infrastructure/firebase/auth";
import { isOnlineConfigured } from "@/infrastructure/firebase/config";
import { createRoom } from "@/infrastructure/firebase/rooms";
import { Button } from "../components/Button";
import { Notice } from "../components/Notice";
import { PageLayout } from "../components/PageLayout";
import { TextField } from "../components/TextField";
import { useDisplayName } from "../hooks/useDisplayName";
import { findGameModule, supportsOnlinePlay } from "../games/registry";
import { NotFoundPage } from "./NotFoundPage";

/** Creates a private online room for a game and sends the host to it. */
export function CreateRoomPage() {
  const { gameType } = useParams();
  const module = findGameModule(gameType);
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useDisplayName();
  const [isCreating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!module) return <NotFoundPage message="No such game exists in these lands." />;

  const backTo = `/play/${module.game.gameType}`;
  const unavailable = !isOnlineConfigured
    ? "Online play isn't set up on this site yet."
    : !supportsOnlinePlay(module)
      ? "This game can't be played online yet."
      : null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const name = normalizeDisplayName(displayName, "Player 1");
      setDisplayName(name);
      const uid = await ensureSignedIn();
      const code = await createRoom(module.game.gameType, { id: uid, displayName: name });
      navigate(`/room/${code}`, { replace: true });
    } catch (cause) {
      setError(describeError(cause));
      setCreating(false);
    }
  };

  return (
    <PageLayout title={module.title} backTo={backTo}>
      {unavailable ? (
        <Notice tone="warning">{unavailable}</Notice>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold">Open a private room</h2>
            <p className="mt-1 text-ink-700 italic">
              You'll receive a code to send your friend. Only the two of you may enter.
            </p>
          </div>
          <TextField
            label="Your name"
            placeholder="Player 1"
            value={displayName}
            maxLength={MAX_DISPLAY_NAME_LENGTH}
            autoComplete="nickname"
            onChange={(event) => setDisplayName(event.target.value)}
          />
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" fullWidth className="mt-auto" disabled={isCreating}>
            {isCreating ? "Opening the room…" : "Open the room"}
          </Button>
        </form>
      )}
    </PageLayout>
  );
}
