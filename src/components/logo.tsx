/**
 * Balance point — a flat moss slab with a round lake stone resting at the
 * tipping point.
 *
 * On a moss header the slab would disappear into the background, so the mark
 * takes the same inverted treatment the app icon uses: washi slab, pale lake
 * stone.
 */
export type LogoTone = "default" | "on-moss";

const SLAB = { default: "#55663F", "on-moss": "#F6F1E7" } as const;
const STONE = { default: "#7D97A5", "on-moss": "#B9C8CF" } as const;

export function BalancePointMark({
  className,
  tone = "default",
}: {
  className?: string;
  tone?: LogoTone;
}) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden focusable="false">
      <ellipse
        cx="48"
        cy="70"
        rx="33"
        ry="10"
        fill={SLAB[tone]}
        transform="rotate(-6 48 70)"
      />
      <circle cx="61" cy="50" r="10" fill={STONE[tone]} />
    </svg>
  );
}

/** The mark plus the wordmark. The text carries the accessible name. */
export function Logo({
  tone = "default",
  className,
}: {
  tone?: LogoTone;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <BalancePointMark className="h-7 w-7 shrink-0" tone={tone} />
      <span className="display text-base tracking-wide">Steady</span>
    </span>
  );
}
