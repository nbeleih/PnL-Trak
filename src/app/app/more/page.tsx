import Link from "next/link";
import {
  BookOpenText,
  ChevronRight,
  Crosshair,
  KeyRound,
  ListChecks,
  Settings,
  Wallet,
} from "lucide-react";

import { requireOnboarded } from "@/lib/auth/context";
import { signOut } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { DeleteAccountButton } from "@/components/account/delete-account";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export const metadata = { title: "More" };

const links = [
  {
    href: "/app/settings/preferences",
    icon: Settings,
    title: "Preferences",
    description: "Timezone, currency, week start, weekends",
  },
  {
    href: "/app/settings/integrations",
    icon: KeyRound,
    title: "AI integrations",
    description: "OpenAI / Anthropic keys, models, privacy",
  },
  {
    href: "/app/accounts",
    icon: Wallet,
    title: "Trading accounts",
    description: "Manage the accounts you journal against",
  },
  {
    href: "/app/knowledge",
    icon: BookOpenText,
    title: "Strategy knowledge base",
    description: "Setups, acronyms, and rules the AI learns from",
  },
  {
    href: "/app/strategies",
    icon: Crosshair,
    title: "Strategies & setups",
    description: "Manage the setups that tag your trades",
  },
  {
    href: "/app/trades",
    icon: ListChecks,
    title: "All trades",
    description: "Search, filter, and export your journal",
  },
] as const;

export default async function MorePage() {
  const ctx = await requireOnboarded();

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">More</h1>
        <p className="text-sm text-muted-foreground">
          Signed in as {ctx.email}
        </p>
      </div>

      <ul className="divide-y rounded-xl border">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                className="flex items-center gap-4 p-4 transition-colors hover:bg-accent active:bg-accent"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{link.title}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {link.description}
                  </span>
                </span>
                <ChevronRight
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="flex items-center justify-between rounded-xl border p-4">
        <div>
          <p className="text-sm font-medium">Appearance</p>
          <p className="text-xs text-muted-foreground">
            Light, dark, or follow your device.
          </p>
        </div>
        <ThemeToggle />
      </div>

      <form action={signOut}>
        <Button type="submit" variant="outline" className="w-full">
          Sign out
        </Button>
      </form>

      <div className="space-y-3 rounded-xl border border-destructive/40 p-4">
        <div>
          <p className="text-sm font-medium">Your data</p>
          <p className="text-xs text-muted-foreground">
            Download everything you own as JSON, or erase the account
            permanently.
          </p>
        </div>
        <Button asChild variant="outline" className="w-full">
          <a href="/app/export" download>
            Export my data (JSON)
          </a>
        </Button>
        <DeleteAccountButton />
      </div>

      <p className="text-center text-xs text-muted-foreground">
        PnL Trak provides historical analysis of your own journal — not
        financial advice.
      </p>
    </div>
  );
}
