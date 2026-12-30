import type { ReactNode } from "react";

type Tone = "info" | "warning" | "error";

const accents: Record<Tone, string> = {
  info: "bg-ink-500",
  warning: "bg-gold-500",
  error: "bg-blood-600",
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
      className={`panel relative flex items-start gap-3 overflow-hidden py-4 pr-4 pl-5 ${
        tone === "error" ? "text-blood-700" : ""
      }`}
    >
      <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${accents[tone]}`} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-display font-semibold">{title}</p>}
        {children && <div className={title ? "mt-1 italic" : ""}>{children}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="-m-1 grid size-8 shrink-0 place-items-center rounded-full font-display text-ink-500 hover:bg-ink-900/5 hover:text-ink-900"
        >
          ✕
        </button>
      )}
    </div>
  );
}
