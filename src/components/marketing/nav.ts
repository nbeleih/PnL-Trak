/**
 * Single source of truth for the public marketing routes. Used by the header
 * nav, the mobile menu, and the footer so the links never drift apart.
 */
export const MARKETING_NAV = [
  { href: "/calendar", label: "Calendar" },
  { href: "/ai-analyst", label: "AI Analyst" },
  { href: "/bulk-entry", label: "Bulk entry" },
  { href: "/analytics", label: "Analytics" },
] as const;

export type MarketingNavItem = (typeof MARKETING_NAV)[number];
