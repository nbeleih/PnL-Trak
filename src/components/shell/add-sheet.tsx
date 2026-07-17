"use client";

import Link from "next/link";
import { BookOpenText, NotebookPen, Wand2, Zap } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const options = [
  {
    href: "/app/trades/new?mode=quick",
    icon: Zap,
    title: "Quick trade",
    description: "Date, symbol, direction, P&L — done.",
  },
  {
    href: "/app/trades/new",
    icon: NotebookPen,
    title: "Full trade",
    description: "All fields: prices, risk, emotions, screenshots.",
  },
  {
    href: "/app/import",
    icon: Wand2,
    title: "AI bulk entry",
    description: "Describe one or many trades in plain English.",
  },
  {
    href: "/app/journal/today",
    icon: BookOpenText,
    title: "Daily journal",
    description: "Plan, review, and lessons for the whole day.",
  },
] as const;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function AddSheet({ open, onOpenChange }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="pb-[env(safe-area-inset-bottom)]">
        <SheetHeader>
          <SheetTitle>Add to your journal</SheetTitle>
          <SheetDescription className="sr-only">
            Choose what kind of entry to create.
          </SheetDescription>
        </SheetHeader>
        <div className="grid gap-2 p-4 pt-0">
          {options.map((option) => {
            const Icon = option.icon;
            return (
              <Link
                key={option.href}
                href={option.href}
                onClick={() => onOpenChange(false)}
                className="flex items-center gap-4 rounded-xl border p-4 transition-colors hover:bg-accent active:bg-accent"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-medium">{option.title}</span>
                  <span className="block text-sm text-muted-foreground">
                    {option.description}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
