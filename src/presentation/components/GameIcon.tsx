import type { AnyGameModule } from "../games/types";

const sizes = {
  md: { box: "size-14", glyph: "text-3xl", inner: "inset-1" },
  lg: { box: "size-24", glyph: "text-6xl", inner: "inset-1.5" },
};

/**
 * An illuminated capital, as in a manuscript: the game's first letter
 * (or its icon, if it has one) on a red ground inside a gilt frame.
 */
export function GameIcon({ module, size = "md" }: { module: AnyGameModule; size?: keyof typeof sizes }) {
  const s = sizes[size];
  return (
    <span
      aria-hidden
      className={`relative grid shrink-0 place-items-center rounded-[3px] border-2 border-gold-500 bg-blood-600 shadow-[0_3px_8px_-3px_rgb(43_27_16/0.6)] ${s.box}`}
    >
      <span className={`absolute rounded-[2px] border border-gold-300/50 ${s.inner}`} />
      <span className={`font-decorative leading-none font-bold text-gold-300 ${s.glyph}`}>
        {module.icon ?? module.title.trim().charAt(0).toUpperCase()}
      </span>
    </span>
  );
}
