"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  ListChecks,
  MoreHorizontal,
  Plus,
  Sparkles,
} from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { AddSheet } from "@/components/shell/add-sheet";

/**
 * Five slots, so the Add button lands on the true centre — with an even
 * count there is no middle column and the filled circle reads as lopsided.
 * Two destinations flank it either side. (Home is the calendar now; Trades
 * takes the freed slot, which also saves a trip through More.)
 */
const items = [
  { href: "/app/dashboard", label: "Home", icon: Home },
  { href: "/app/trades", label: "Trades", icon: ListChecks },
  { href: "__add__", label: "Add", icon: Plus },
  { href: "/app/ai", label: "AI", icon: Sparkles },
  { href: "/app/more", label: "More", icon: MoreHorizontal },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const [addOpen, setAddOpen] = useState(false);

  return (
    <>
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto grid h-16 w-full max-w-2xl grid-cols-5">
          {items.map((item) => {
            if (item.href === "__add__") {
              return (
                <button
                  key="add"
                  type="button"
                  onClick={() => setAddOpen(true)}
                  aria-label="Add entry"
                  className="group flex flex-col items-center justify-center gap-1"
                >
                  <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-transform duration-100 group-active:scale-90">
                    <Plus className="size-5" aria-hidden />
                  </span>
                </button>
              );
            }
            const active = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-opacity duration-100 active:opacity-50",
                  active ? "text-foreground" : "text-muted-foreground"
                )}
              >
                <Icon className="size-5" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
      <AddSheet open={addOpen} onOpenChange={setAddOpen} />
    </>
  );
}
