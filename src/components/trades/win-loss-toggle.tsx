"use client";

import type { PnlKind, PnlKindChoice } from "@/lib/import/review-validation";
import { cn } from "@/lib/utils";

/**
 * The one P&L sign control for the whole app. The user types an unsigned
 * amount and states the direction here, so a loss never depends on
 * remembering a minus sign — quick entry, full entry, edit, and bulk
 * AI entry all use this same pair of buttons.
 */
export function WinLossToggle({
  value,
  onChange,
  invalid = false,
  label,
}: {
  value: PnlKindChoice;
  onChange: (kind: PnlKind) => void;
  invalid?: boolean;
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "flex shrink-0 gap-0.5 rounded-lg border p-0.5",
        invalid && "border-destructive ring-2 ring-destructive"
      )}
    >
      {(["profit", "loss"] as const).map((kind) => {
        const active = value === kind;
        return (
          <button
            key={kind}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(kind)}
            className={cn(
              "rounded-md px-3 py-1 text-sm font-medium transition-colors",
              !active && "text-muted-foreground hover:bg-accent",
              active && kind === "profit" && "bg-emerald-600 text-white",
              active && kind === "loss" && "bg-red-600 text-white"
            )}
          >
            {kind === "profit" ? "Win" : "Loss"}
          </button>
        );
      })}
    </div>
  );
}
