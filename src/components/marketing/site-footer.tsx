import Link from "next/link";

import { Logo } from "@/components/brand/logo";

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Calendar", href: "/calendar" },
      { label: "AI Analyst", href: "/ai-analyst" },
      { label: "Bulk entry", href: "/bulk-entry" },
      { label: "Analytics", href: "/analytics" },
    ],
  },
  {
    title: "Get started",
    links: [
      { label: "Create account", href: "/signup" },
      { label: "Sign in", href: "/login" },
      { label: "How it works", href: "/#how" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="max-w-xs">
            <Logo size="md" aria-hidden />
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              A trading journal for desktop and mobile, with an AI analyst that
              speaks your trading language.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:gap-16">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground/70">
                  {col.title}
                </p>
                <ul className="mt-3 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 PnL Trak. All rights reserved.</p>
          <p className="max-w-md text-balance sm:text-right">
            Historical analysis of your own journal. Not financial advice.
          </p>
        </div>
      </div>
    </footer>
  );
}
