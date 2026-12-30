export function Spinner({ className = "size-6" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block animate-spin rounded-full border-2 border-white/20 border-t-cyan-300 ${className}`}
    />
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-slate-400">
      <Spinner className="size-8" />
      <p>{label}</p>
    </div>
  );
}
