import type { AnyGameModule } from "../games/types";

const sizes = {
  md: { box: "size-14 rounded-2xl", icon: "text-3xl", initials: "text-xl" },
  lg: { box: "size-24 rounded-[2rem]", icon: "text-6xl", initials: "text-4xl" },
};

function initials(title: string): string {
  return title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

/** The game's icon, or its initials when it has none. */
export function GameIcon({ module, size = "md" }: { module: AnyGameModule; size?: keyof typeof sizes }) {
  const s = sizes[size];
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center bg-linear-to-br from-cyan-400/25 to-blue-500/25 ${s.box} ${
        module.icon ? s.icon : `${s.initials} font-black tracking-tight text-cyan-100`
      }`}
    >
      {module.icon ?? initials(module.title)}
    </span>
  );
}
