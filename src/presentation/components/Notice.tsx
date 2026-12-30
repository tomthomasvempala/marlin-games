import type { ReactNode } from "react";

type Tone = "info" | "warning" | "error";

const tones: Record<Tone, string> = {
  info: "bg-white/5 ring-white/10 text-slate-200",
  warning: "bg-amber-400/10 ring-amber-300/30 text-amber-100",
  error: "bg-rose-500/10 ring-rose-400/30 text-rose-100",
};

interface NoticeProps {
  tone?: Tone;
  title?: string;
  children?: ReactNode;
  onDismiss?: () => void;
}

export function Notice({ tone = "info", title, children, onDismiss }: NoticeProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-2xl p-4 text-sm ring-1 ${tones[tone]}`}
    >
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? "mt-1 opacity-80" : ""}>{children}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="-m-1 grid size-8 shrink-0 place-items-center rounded-full opacity-70 hover:bg-white/10 hover:opacity-100"
        >
          ✕
        </button>
      )}
    </div>
  );
}
