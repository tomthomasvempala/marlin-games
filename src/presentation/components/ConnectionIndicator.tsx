import type { ConnectionState } from "@/application/online/useOnlineRoom";

export function ConnectionIndicator({ connection }: { connection: ConnectionState }) {
  if (connection === "online") {
    return (
      <span className="flex items-center gap-1.5 text-xs text-slate-400">
        <span className="size-2 rounded-full bg-emerald-400" aria-hidden />
        Online
      </span>
    );
  }

  return (
    <span role="status" className="flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-medium text-amber-200">
      <span className="size-2 animate-pulse rounded-full bg-amber-300" aria-hidden />
      {connection === "reconnecting" ? "Reconnecting…" : "Connecting…"}
    </span>
  );
}
