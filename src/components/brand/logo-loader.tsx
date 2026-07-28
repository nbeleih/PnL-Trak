import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";
import {
  BRAND,
  GLYPH_DOT,
  GLYPH_LENGTH,
  GLYPH_PATH,
  GLYPH_STROKE_WIDTH,
  GLYPH_VIEWBOX,
} from "@/lib/brand";

/**
 * The PnL Trak mark, animated as a loading indicator — the equity curve draws
 * itself and the node pops in, rather than a generic spinner.
 *
 * Hook-free on purpose, so it renders as a server component inside loading.tsx
 * and equally as a child of a client component.
 */

/** Matches <LogoMark>: `auto` follows theme tokens, `onDark` forces the hex. */
type Tone = "auto" | "onDark";

export function LogoLoader({
  variant = "inline",
  tone = "auto",
  label,
  className,
  glyphClassName,
}: {
  /**
   * `page` — centred, height-reserving fallback for a whole route.
   * `inline` — icon-sized, for swapping in place of a button glyph.
   */
  variant?: "page" | "inline";
  tone?: Tone;
  /**
   * Screen-reader text. `page` announces "Loading" by default; `inline` is
   * decorative by default so a pending button doesn't announce twice.
   */
  label?: string | null;
  className?: string;
  /** Overrides the glyph size (defaults: size-10 page, size-4 inline). */
  glyphClassName?: string;
}) {
  const green = tone === "onDark" ? BRAND.greenDark : undefined;
  const srText =
    label === undefined ? (variant === "page" ? "Loading" : null) : label;

  const glyph = (
    <svg
      viewBox={GLYPH_VIEWBOX}
      fill="none"
      aria-hidden
      // Single source of truth for the dash maths; the keyframes read this.
      style={{ "--pt-glyph-len": GLYPH_LENGTH } as CSSProperties}
      className={cn(variant === "page" ? "size-10" : "size-4", glyphClassName)}
    >
      <path
        d={GLYPH_PATH}
        className={cn(
          "animate-glyph-draw motion-reduce:animate-none",
          tone === "onDark" ? undefined : "stroke-brand"
        )}
        stroke={green}
        strokeWidth={GLYPH_STROKE_WIDTH}
        strokeLinecap="round"
        strokeLinejoin="round"
        // Presentation attribute, not CSS: under prefers-reduced-motion the
        // animation drops, dashoffset falls back to 0, and this dash still
        // covers the path — a calm, fully drawn mark instead of a blank box.
        strokeDasharray={GLYPH_LENGTH}
      />
      <circle
        cx={GLYPH_DOT.cx}
        cy={GLYPH_DOT.cy}
        r={GLYPH_DOT.r}
        className={cn(
          "animate-glyph-node motion-reduce:animate-none",
          tone === "onDark" ? undefined : "fill-brand"
        )}
        fill={green}
        // Without fill-box the scale pivots on the SVG origin and the node
        // slides off-canvas instead of popping in place.
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
      />
    </svg>
  );

  if (variant === "inline") {
    return (
      <span
        {...(srText ? { role: "status" } : { "aria-hidden": true })}
        className={cn("inline-flex items-center justify-center", className)}
      >
        {glyph}
        {srText ? <span className="sr-only">{srText}</span> : null}
      </span>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        // flex-1 works because the app layout's inner container is
        // `flex w-full flex-1 flex-col`; the min height stops the swap to real
        // content from jumping the scroll position.
        "flex min-h-[55vh] flex-1 items-center justify-center",
        className
      )}
    >
      {glyph}
      <span className="sr-only">{srText ?? "Loading"}</span>
    </div>
  );
}
