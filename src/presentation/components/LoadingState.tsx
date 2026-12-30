import { CompassStar } from "./Ornaments";

export function Spinner({ className = "size-6" }: { className?: string }) {
  return <CompassStar className={`animate-spin-slow text-gold-500 ${className}`} />;
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-ink-500">
      <Spinner className="size-10" />
      <p className="italic">{label}</p>
    </div>
  );
}
