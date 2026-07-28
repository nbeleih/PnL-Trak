"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenText,
  CalendarDays,
  Crosshair,
  Home,
  KeyRound,
  ListChecks,
  Plus,
  Settings,
  Sparkles,
  UserRound,
  Wallet,
  Wand2,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SignOutButton } from "@/components/auth/sign-out-button";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Marks active for nested routes too (e.g. /app/trades/[id]). */
  match?: string;
};

const MAIN: NavItem[] = [
  { href: "/app/dashboard", label: "Dashboard", icon: Home },
  { href: "/app/calendar", label: "Calendar", icon: CalendarDays, match: "/app/calendar" },
  { href: "/app/trades", label: "Trades", icon: ListChecks, match: "/app/trades" },
  { href: "/app/ai", label: "AI Analyst", icon: Sparkles, match: "/app/ai" },
  { href: "/app/import", label: "Bulk entry", icon: Wand2, match: "/app/import" },
];

const LIBRARY: NavItem[] = [
  { href: "/app/knowledge", label: "Knowledge base", icon: BookOpenText, match: "/app/knowledge" },
  { href: "/app/strategies", label: "Strategies & setups", icon: Crosshair },
  { href: "/app/accounts", label: "Trading accounts", icon: Wallet },
];

const SETTINGS: NavItem[] = [
  { href: "/app/settings/preferences", label: "Preferences", icon: Settings },
  { href: "/app/settings/integrations", label: "AI integrations", icon: KeyRound },
  { href: "/app/more", label: "Account & data", icon: UserRound },
];

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors duration-150",
        active
          ? "bg-muted font-medium text-foreground"
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
      )}
    >
      <Icon
        className={cn(
          "size-4 shrink-0 transition-colors duration-150",
          active ? "text-foreground" : "text-muted-foreground/70 group-hover:text-foreground"
        )}
        aria-hidden
      />
      {item.label}
    </Link>
  );
}

function Section({
  title,
  items,
  pathname,
}: {
  title?: string;
  items: NavItem[];
  pathname: string;
}) {
  return (
    <div className="space-y-0.5">
      {title ? (
        <p className="px-2.5 pb-1 pt-4 text-[11px] font-medium uppercase tracking-wide text-muted-foreground/70">
          {title}
        </p>
      ) : null}
      {items.map((item) => {
        const active = item.match
          ? pathname.startsWith(item.match)
          : pathname === item.href;
        return <NavLink key={item.href} item={item} active={active} />;
      })}
    </div>
  );
}

type Props = {
  displayName: string;
  email: string | null;
};

export function Sidebar({ displayName, email }: Props) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r bg-background lg:flex">
      <div className="flex items-center px-5 pb-4 pt-5">
        <Link href="/app/dashboard" aria-label="PnL Trak — Dashboard">
          <Logo size="md" aria-hidden />
        </Link>
      </div>

      <div className="px-3">
        <Button asChild size="sm" className="w-full justify-start gap-2">
          <Link href="/app/trades/new">
            <Plus className="size-4" aria-hidden />
            New trade
          </Link>
        </Button>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 pt-4">
        <Section items={MAIN} pathname={pathname} />
        <Section title="Library" items={LIBRARY} pathname={pathname} />
        <Section title="Settings" items={SETTINGS} pathname={pathname} />
      </nav>

      <div className="space-y-3 border-t px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{displayName}</p>
            {email ? (
              <p className="truncate text-xs text-muted-foreground">{email}</p>
            ) : null}
          </div>
          <ThemeToggle className="shrink-0" />
        </div>
        <SignOutButton size="sm" className="w-full justify-start" />
      </div>
    </aside>
  );
}
