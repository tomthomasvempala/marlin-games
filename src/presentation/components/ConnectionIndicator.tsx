import type { ConnectionState } from "@/application/online/useOnlineRoom";

export function ConnectionIndicator({ connection }: { connection: ConnectionState }) {
  if (connection === "online") {
    return (
      <span className="flex items-center gap-1.5 text-sm text-ink-500 italic">
        <span className="size-2 rotate-45 bg-forest-500" aria-hidden />
        Connected
      </span>
    );
  }

  return (
    <span role="status" className="flex items-center gap-1.5 text-sm text-blood-700 italic">
      <span className="size-2 rotate-45 animate-pulse bg-blood-500" aria-hidden />
      {connection === "reconnecting" ? "Reconnecting…" : "Connecting…"}
    </span>
  );
}
