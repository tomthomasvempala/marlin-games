/** Hand-drawn SVG ornaments and icons, replacing emoji throughout the UI. */

interface IconProps {
  className?: string;
}

/** Horizontal rule with a central diamond fleuron. */
export function Divider({ className = "" }: IconProps) {
  return (
    <div aria-hidden className={`flex items-center gap-3 text-gold-600 ${className}`}>
      <span className="h-px flex-1 bg-linear-to-r from-transparent via-ink-500/50 to-ink-500/60" />
      <Fleuron className="h-3 w-9" />
      <span className="h-px flex-1 bg-linear-to-l from-transparent via-ink-500/50 to-ink-500/60" />
    </div>
  );
}

export function Fleuron({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 36 12" className={className} fill="currentColor" aria-hidden>
      <path d="M18 0 L23 6 L18 12 L13 6 Z" />
      <circle cx="7" cy="6" r="1.6" />
      <circle cx="29" cy="6" r="1.6" />
      <path d="M0 6 L4 5.2 V6.8 Z M36 6 L32 5.2 V6.8 Z" />
    </svg>
  );
}

/** Eight-pointed star, used as a slow-turning loading indicator. */
export function CompassStar({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 0 L14 10 L24 12 L14 14 L12 24 L10 14 L0 12 L10 10 Z" />
      <path d="M12 4 L13 11 L20 12 L13 13 L12 20 L11 13 L4 12 L11 11 Z" opacity="0.5" transform="rotate(45 12 12)" />
    </svg>
  );
}

export function Crown({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M3 18 L2 7 L7.5 11 L12 4 L16.5 11 L22 7 L21 18 Z"
        fill="var(--color-gold-400)"
        stroke="var(--color-gold-600)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <rect x="3" y="18" width="18" height="2.5" rx="0.5" fill="var(--color-gold-500)" />
      <circle cx="12" cy="13.5" r="1.6" fill="var(--color-blood-600)" />
    </svg>
  );
}

/** Heater shield. */
export function Shield({ className = "", fill }: IconProps & { fill: string }) {
  return (
    <svg viewBox="0 0 24 26" className={className} aria-hidden>
      <path
        d="M12 1 L22.5 4 V11.5 C22.5 18 18 22.5 12 25 C6 22.5 1.5 18 1.5 11.5 V4 Z"
        fill={fill}
        stroke="var(--color-gold-400)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Crossed swords: playing together at one table. */
export function CrossedSwords({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <path d="M5 5 L22 22 M5 5 L5 9 M5 5 L9 5" />
      <path d="M27 5 L10 22 M27 5 L27 9 M27 5 L23 5" />
      <path d="M19 25 L25 19 M24 24 L27.5 27.5" />
      <path d="M13 25 L7 19 M8 24 L4.5 27.5" />
    </svg>
  );
}

/** Sealed letter: inviting a friend from afar. */
export function SealedLetter({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect x="3" y="7" width="26" height="18" rx="1" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3.5 8 L16 18 L28.5 8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="16" cy="18" r="4.2" fill="var(--color-blood-600)" stroke="var(--color-blood-700)" strokeWidth="1" />
      <path d="M16 15.8 L17 18 L16 20.2 L15 18 Z" fill="var(--color-gold-300)" />
    </svg>
  );
}

export function ChevronLeft({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M15 5 L8 12 L15 19" />
    </svg>
  );
}

export function ChevronRight({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 5 L16 12 L9 19" />
    </svg>
  );
}
