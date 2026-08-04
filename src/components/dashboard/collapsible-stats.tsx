"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

/** Read on the server too (see dashboard page) so the first paint is right. */
export const STATS_COLLAPSED_COOKIE = "dashboard_stats_collapsed";

/**
 * Wraps the dashboard's numbers (total P&L and the stat grid) in a header the
 * user can collapse. The choice is written to a cookie — not just local state —
 * so it survives navigation and future visits, and the server reads the same
 * cookie to render the collapsed/expanded state on the first paint, avoiding a
 * flash of the opposite state.
 */
export function CollapsibleStats({
  defaultCollapsed,
  children,
}: {
  defaultCollapsed: boolean;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    // One year, path-wide, lax — a UI preference, not sensitive.
    document.cookie = `${STATS_COLLAPSED_COOKIE}=${
      next ? "1" : "0"
    }; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Performance
        </h2>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {collapsed ? "Show" : "Hide"}
          <ChevronDown
            className={cn(
              "size-4 transition-transform duration-200",
              !collapsed && "rotate-180"
            )}
            aria-hidden
          />
        </button>
      </div>
      {collapsed ? null : <div className="space-y-4">{children}</div>}
    </section>
  );
}
