export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[3px] px-5 py-3 " +
  "transition select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-50 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500";

/** Spaced inscriptional capitals, for buttons that carry weight. */
const capitals = "font-display text-sm font-semibold tracking-[0.14em] uppercase";

const variants: Record<ButtonVariant, string> = {
  // Wax-seal red with a gilt inner rule.
  primary:
    `${capitals} border border-blood-700 bg-blood-600 text-parchment-50 ring-1 ring-gold-400/40 ring-inset ` +
    "shadow-[inset_0_1px_0_rgb(255_255_255/0.18),inset_0_-2px_0_rgb(0_0_0/0.25),0_2px_0_var(--color-blood-700),0_4px_10px_-4px_rgb(43_27_16/0.6)] " +
    "hover:bg-blood-500",
  secondary:
    `${capitals} border border-ink-700/60 bg-parchment-50/60 text-ink-900 ` +
    "shadow-[inset_0_0_0_2px_var(--color-parchment-50),inset_0_0_0_3px_rgb(74_52_34/0.2),0_2px_0_rgb(74_52_34/0.35)] " +
    "hover:bg-parchment-50",
  // Quiet actions read like a link in a manuscript.
  ghost: "font-body text-lg text-ink-700 italic underline-offset-4 hover:text-ink-900 hover:underline",
  danger: `${capitals} border border-blood-600/60 text-blood-700 hover:bg-blood-600/10`,
};

export function buttonClasses(variant: ButtonVariant = "primary", fullWidth = false): string {
  return `${base} ${variants[variant]}${fullWidth ? " w-full" : ""}`;
}
