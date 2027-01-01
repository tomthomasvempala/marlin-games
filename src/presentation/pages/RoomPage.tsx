import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router";
import type { RoomRecord } from "@/application/online/room";
import { isValidRoomCode, normalizeRoomCode } from "@/application/online/roomCode";
import { useOnlineGame } from "@/application/online/useOnlineGame";
import { useOnlineRoom, type ConnectionState } from "@/application/online/useOnlineRoom";
import { MAX_DISPLAY_NAME_LENGTH, normalizeDisplayName } from "@/domain";
import { isOnlineConfigured } from "@/infrastructure/firebase/config";
import { Button, ButtonLink } from "../components/Button";
import { ConnectionIndicator } from "../components/ConnectionIndicator";
import { GameScreen } from "../components/GameScreen";
import { LoadingState, Spinner } from "../components/LoadingState";
import { Notice } from "../components/Notice";
import { Divider } from "../components/Ornaments";
import { PageLayout } from "../components/PageLayout";
import { TextField } from "../components/TextField";
import { useDisplayName } from "../hooks/useDisplayName";
import { findGameModule } from "../games/registry";
import type { AnyGameModule } from "../games/types";

/** `/room/:code` — joins or resumes an online room. Shareable as an invite link. */
export function RoomPage() {
  const { code: rawCode = "" } = useParams();
  const code = normalizeRoomCode(rawCode);
  const [displayName, setDisplayName] = useDisplayName();
  const [hasName, setHasName] = useState(() => displayName.trim().length > 0);

  if (!isOnlineConfigured) {
    return (
      <RoomMessage title="Online play" tone="warning" message="Online play isn't set up on this site yet." />
    );
  }

  if (!isValidRoomCode(code)) {
    return <RoomMessage title="Join a room" tone="error" message="That room code doesn't look right." />;
  }

  if (!hasName) {
    return (
      <NamePrompt
        name={displayName}
        onChange={setDisplayName}
        onSubmit={() => {
          setDisplayName(normalizeDisplayName(displayName, "Player 2"));
          setHasName(true);
        }}
      />
    );
  }

  return <RoomSession key={code} code={code} displayName={normalizeDisplayName(displayName, "Player")} />;
}

function RoomSession({ code, displayName }: { code: string; displayName: string }) {
  const { state, connection } = useOnlineRoom(code, displayName);

  if (state.phase === "connecting") {
    return (
      <PageLayout title={`Room ${code}`} backTo="/">
        <LoadingState label="Entering the room…" />
      </PageLayout>
    );
  }

  if (state.phase === "error") {
    return <RoomMessage title={`Room ${code}`} tone="error" message={state.message} showJoin />;
  }

  const module = findGameModule(state.room.gameType);
  if (!module) {
    return (
      <RoomMessage
        title={`Room ${code}`}
        tone="warning"
        message="This room is for a game this version of the app doesn't have. Try refreshing the page."
      />
    );
  }

  return (
    <OnlineMatch module={module} code={code} room={state.room} uid={state.uid} connection={connection} />
  );
}

interface OnlineMatchProps {
  module: AnyGameModule;
  code: string;
  room: RoomRecord;
  uid: string;
  connection: ConnectionState;
}

function OnlineMatch({ module, code, room, uid, connection }: OnlineMatchProps) {
  const navigate = useNavigate();
  const { session, rematch, leave } = useOnlineGame(code, module.game, room, uid);
  const [isLeaving, setLeaving] = useState(false);

  const handleLeave = async (confirmFirst: boolean) => {
    if (confirmFirst && !window.confirm("Leave the table? The game will end for you both.")) return;
    setLeaving(true);
    try {
      await leave();
    } catch {
      // Leaving is best-effort; the room can still be cleaned up later.
    }
    navigate("/", { replace: true });
  };

  const header = <ConnectionIndicator connection={connection} />;
  const title = module.title;

  if (room.status === "WAITING") {
    return (
      <PageLayout title={title} backTo="/" headerAccessory={header}>
        <WaitingRoom code={code} onCancel={() => handleLeave(false)} isLeaving={isLeaving} />
      </PageLayout>
    );
  }

  const leaver = room.players.player1.id === room.abandonedBy ? room.players.player1 : room.players.player2;
  const abandonedMessage =
    room.status === "ABANDONED"
      ? room.abandonedBy === uid
        ? "You left the table."
        : `${leaver?.displayName ?? "Your friend"} has left the table.`
      : null;

  if (!session) {
    return (
      <RoomMessage
        title={title}
        tone={abandonedMessage ? "info" : "error"}
        message={abandonedMessage ?? "We couldn't read this game. Try starting a new room."}
      />
    );
  }

  const isCompleted = room.status === "COMPLETED";
  const isAbandoned = room.status === "ABANDONED";

  return (
    <PageLayout title={title} backTo="/" headerAccessory={header}>
      <GameScreen
        module={module}
        session={session}
        banner={abandonedMessage && <Notice tone="warning">{abandonedMessage}</Notice>}
        actions={
          isAbandoned ? (
            <ButtonLink to="/" fullWidth>
              Return to the games
            </ButtonLink>
          ) : (
            <>
              {isCompleted && (
                <Button onClick={rematch} fullWidth disabled={session.isPending}>
                  Another round
                </Button>
              )}
              <Button
                variant={isCompleted ? "ghost" : "danger"}
                onClick={() => handleLeave(!isCompleted)}
                disabled={isLeaving}
                fullWidth
              >
                Leave the table
              </Button>
            </>
          )
        }
      />
    </PageLayout>
  );
}

function WaitingRoom({ code, onCancel, isLeaving }: { code: string; onCancel: () => void; isLeaving: boolean }) {
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const inviteUrl = `${window.location.origin}/room/${code}`;

  const copy = async (value: string, kind: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      // Clipboard may be blocked; the code is visible on screen anyway.
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Destiny Games", text: `Join me for a game! Room code: ${code}`, url: inviteUrl });
        return;
      } catch {
        // Cancelled or unsupported; fall back to copying the link.
      }
    }
    await copy(inviteUrl, "link");
  };

  return (
    <div className="flex flex-1 flex-col gap-6">
      <section className="panel flex flex-col items-center gap-3 px-6 pt-5 pb-6 text-center">
        <p className="smallcaps text-ink-500">Your room code</p>
        <button
          type="button"
          onClick={() => copy(code, "code")}
          className="font-display text-5xl font-bold tracking-[0.18em] text-ink-900"
          aria-label={`Room code ${code.split("").join(" ")}. Tap to copy.`}
        >
          {code}
        </button>
        <Divider className="w-40" />
        <p className="h-6 text-blood-600 italic" aria-live="polite">
          {copied === "code" ? "Code copied." : copied === "link" ? "Invitation link copied." : ""}
        </p>
        <Button onClick={share} fullWidth>
          Send invitation
        </Button>
      </section>

      <div className="flex items-center justify-center gap-3 text-ink-700 italic">
        <Spinner className="size-5" />
        <span>Awaiting your challenger…</span>
      </div>

      <Button variant="ghost" onClick={onCancel} disabled={isLeaving} className="mt-auto" fullWidth>
        Close the room
      </Button>
    </div>
  );
}

function NamePrompt({
  name,
  onChange,
  onSubmit,
}: {
  name: string;
  onChange: (name: string) => void;
  onSubmit: () => void;
}) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <PageLayout title="Join a game" backTo="/">
      <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold">You have been summoned</h2>
          <p className="mt-1 text-ink-700 italic">By what name shall your friend know you?</p>
        </div>
        <TextField
          label="Your name"
          placeholder="Player 2"
          value={name}
          maxLength={MAX_DISPLAY_NAME_LENGTH}
          autoComplete="nickname"
          autoFocus
          onChange={(event) => onChange(event.target.value)}
        />
        <Button type="submit" fullWidth className="mt-auto">
          Take your seat
        </Button>
      </form>
    </PageLayout>
  );
}

function RoomMessage({
  title,
  message,
  tone,
  showJoin = false,
}: {
  title: string;
  message: string;
  tone: "info" | "warning" | "error";
  showJoin?: boolean;
}) {
  return (
    <PageLayout title={title} backTo="/">
      <Notice tone={tone}>{message}</Notice>
      <div className="mt-auto flex flex-col gap-3">
        {showJoin && (
          <ButtonLink to="/join" variant="secondary" fullWidth>
            Try another code
          </ButtonLink>
        )}
        <ButtonLink to="/" fullWidth>
          Return to the games
        </ButtonLink>
      </div>
    </PageLayout>
  );
}
