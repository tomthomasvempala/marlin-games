export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-semibold " +
  "transition select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/20 hover:bg-cyan-300",
  secondary: "bg-white/8 text-white ring-1 ring-white/10 hover:bg-white/12",
  ghost: "text-slate-300 hover:bg-white/5 hover:text-white",
  danger: "bg-rose-500/15 text-rose-200 ring-1 ring-rose-400/30 hover:bg-rose-500/25",
};

export function buttonClasses(variant: ButtonVariant = "primary", fullWidth = false): string {
  return `${base} ${variants[variant]}${fullWidth ? " w-full" : ""}`;
}
