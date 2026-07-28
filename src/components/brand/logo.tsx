import { cn } from "@/lib/utils";
import {
  BRAND,
  GLYPH_DOT,
  GLYPH_PATH,
  GLYPH_STROKE_WIDTH,
  GLYPH_VIEWBOX,
} from "@/lib/brand";

/**
 * `auto` follows the app theme via CSS tokens (light/dark). `onDark` forces the
 * light-on-dark treatment for use on a fixed dark surface — e.g. the auth brand
 * panel — where the theme class isn't applied.
 */
type Tone = "auto" | "onDark";
type Size = "sm" | "md" | "lg";

const SIZES: Record<Size, { tile: string; text: string; gap: string }> = {
  sm: { tile: "size-6", text: "text-[13px]", gap: "gap-2" },
  md: { tile: "size-7", text: "text-[15px]", gap: "gap-2.5" },
  lg: { tile: "size-10", text: "text-2xl", gap: "gap-3" },
};

/** The tile + equity-curve glyph, with no wordmark. */
export function LogoMark({
  tone = "auto",
  className,
}: {
  tone?: Tone;
  className?: string;
}) {
  const green = tone === "onDark" ? BRAND.greenDark : undefined;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[26%] border shadow-sm",
        tone === "onDark"
          ? "border-white/10 bg-white/[0.06]"
          : "border-border bg-card",
        className,
      )}
    >
      <svg
        viewBox={GLYPH_VIEWBOX}
        fill="none"
        className="size-[64%]"
        aria-hidden
      >
        <path
          d={GLYPH_PATH}
          className={tone === "onDark" ? undefined : "stroke-brand"}
          stroke={green}
          strokeWidth={GLYPH_STROKE_WIDTH}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx={GLYPH_DOT.cx}
          cy={GLYPH_DOT.cy}
          r={GLYPH_DOT.r}
          className={tone === "onDark" ? undefined : "fill-brand"}
          fill={green}
        />
      </svg>
    </span>
  );
}

/** The full lockup: mark + "PNL · TRAK" wordmark. */
export function Logo({
  tone = "auto",
  size = "md",
  className,
  "aria-hidden": ariaHidden,
}: {
  tone?: Tone;
  size?: Size;
  className?: string;
  "aria-hidden"?: boolean;
}) {
  const s = SIZES[size];
  const decorative = ariaHidden === true;
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "PnL Trak"}
      aria-hidden={decorative || undefined}
      className={cn(
        "inline-flex items-center",
        s.gap,
        tone === "onDark" ? "text-white" : "text-foreground",
        className,
      )}
    >
      <LogoMark tone={tone} className={s.tile} />
      <span
        aria-hidden
        className={cn(
          "inline-flex items-center font-bold uppercase leading-none tracking-tight",
          s.text,
        )}
      >
        PNL
        <span
          className={cn(
            "mx-[0.34em] inline-block rounded-[2px]",
            tone === "onDark" ? "bg-[#35D15A]" : "bg-brand",
          )}
          style={{ width: "0.32em", height: "0.32em" }}
        />
        TRAK
      </span>
    </span>
  );
}
