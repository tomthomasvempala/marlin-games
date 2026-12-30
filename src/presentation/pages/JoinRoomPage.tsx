import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { isValidRoomCode, normalizeRoomCode, ROOM_CODE_LENGTH } from "@/application/online/roomCode";
import { MAX_DISPLAY_NAME_LENGTH, normalizeDisplayName } from "@/domain";
import { isOnlineConfigured } from "@/infrastructure/firebase/config";
import { Button } from "../components/Button";
import { Notice } from "../components/Notice";
import { PageLayout } from "../components/PageLayout";
import { TextField } from "../components/TextField";
import { useDisplayName } from "../hooks/useDisplayName";

export function JoinRoomPage() {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useDisplayName();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeRoomCode(code);
    if (!isValidRoomCode(normalized)) {
      setError(`Room codes are ${ROOM_CODE_LENGTH} letters and numbers.`);
      return;
    }
    setDisplayName(normalizeDisplayName(displayName, "Player 2"));
    navigate(`/room/${normalized}`);
  };

  return (
    <PageLayout title="Join a game" backTo="/">
      {!isOnlineConfigured ? (
        <Notice tone="warning">Online play isn't set up on this site yet.</Notice>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold">Answer the summons</h2>
            <p className="mt-1 text-ink-700 italic">Enter the code your friend sent you.</p>
          </div>
          <TextField
            label="Room code"
            placeholder="ABC123"
            value={code}
            maxLength={ROOM_CODE_LENGTH + 2}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="text-center font-display text-2xl font-semibold tracking-[0.3em] uppercase placeholder:font-normal"
            onChange={(event) => {
              setCode(event.target.value);
              setError(null);
            }}
          />
          <TextField
            label="Your name"
            placeholder="Player 2"
            value={displayName}
            maxLength={MAX_DISPLAY_NAME_LENGTH}
            autoComplete="nickname"
            onChange={(event) => setDisplayName(event.target.value)}
          />
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" fullWidth className="mt-auto">
            Enter the room
          </Button>
        </form>
      )}
    </PageLayout>
  );
}
