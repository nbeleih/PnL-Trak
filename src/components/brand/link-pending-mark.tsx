"use client";

import { useLinkStatus } from "next/link";

import { LogoLoader } from "@/components/brand/logo-loader";

/**
 * Swaps an icon for the animated logo mark while the enclosing <Link> is
 * navigating.
 *
 * Needed because the calendar's prev/next/Today links only change search
 * params on the same route. Next keys a segment's React state without the
 * search params, so the Suspense boundary is preserved across that transition
 * and no loading.tsx fallback — at any level — will ever render for it. This
 * hook is the only feedback available for those clicks.
 *
 * MUST be rendered as a descendant of <Link>: useLinkStatus reads context and
 * silently returns { pending: false } outside one rather than throwing.
 */
export function LinkPendingMark({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  // Both states are size-4, so the swap causes no layout shift.
  return pending ? <LogoLoader variant="inline" /> : <>{children}</>;
}
