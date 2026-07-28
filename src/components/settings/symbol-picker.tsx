"use client";

import { useMemo, useState } from "react";
import { Check, Search, X } from "lucide-react";

import {
  DEFAULT_SYMBOLS,
  SYMBOL_CATALOG,
  SYMBOL_GROUPS,
  sortByCatalog,
  type CatalogSymbol,
} from "@/lib/trades/symbols";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/**
 * Picks the instruments that appear in every symbol dropdown — quick trade,
 * full trade, edit, and AI bulk entry all read the same list.
 *
 * Submits as repeated `symbols` fields inside the surrounding preferences
 * form. `symbolFieldPresent` marks that this control was rendered at all, so
 * a form that omits it (onboarding) leaves the stored list alone rather than
 * clearing it.
 */
export function SymbolPicker({ defaults }: { defaults: string[] }) {
  const [selected, setSelected] = useState<string[]>(() =>
    sortByCatalog(defaults)
  );
  const [query, setQuery] = useState("");

  const selectedSet = new Set(selected);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SYMBOL_CATALOG;
    return SYMBOL_CATALOG.filter(
      (entry) =>
        entry.symbol.toLowerCase().includes(q) ||
        entry.name.toLowerCase().includes(q) ||
        entry.aliases.some((a) => a.includes(q))
    );
  }, [query]);

  const groups = SYMBOL_GROUPS.map((group) => ({
    group,
    entries: matches.filter((e) => e.group === group),
  })).filter((g) => g.entries.length > 0);

  function toggle(symbol: string) {
    setSelected((prev) =>
      prev.includes(symbol)
        ? prev.filter((s) => s !== symbol)
        : sortByCatalog([...prev, symbol])
    );
  }

  return (
    <div className="space-y-2">
      <input type="hidden" name="symbolFieldPresent" value="1" />
      {selected.map((symbol) => (
        <input key={symbol} type="hidden" name="symbols" value={symbol} />
      ))}

      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="symbol-search">Instruments</Label>
        <span className="text-xs text-muted-foreground tabular-nums">
          {selected.length} selected
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        These are the symbols offered when you add a trade. Pick the charts you
        actually watch.
      </p>

      {selected.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {selected.map((symbol) => (
            <button
              key={symbol}
              type="button"
              onClick={() => toggle(symbol)}
              aria-label={`Remove ${symbol}`}
              className="flex items-center gap-1 rounded-full border bg-secondary px-2.5 py-1 text-xs font-medium transition-colors hover:bg-accent"
            >
              {symbol}
              <X className="size-3 text-muted-foreground" aria-hidden />
            </button>
          ))}
        </div>
      ) : (
        <p role="alert" className="text-xs text-destructive">
          Pick at least one instrument — saving with none keeps the default
          list.
        </p>
      )}

      <div className="relative pt-1">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          id="symbol-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search gold, EURUSD, nasdaq…"
          className="h-9 pl-8"
        />
      </div>

      <div className="max-h-80 overflow-y-auto rounded-lg border">
        {groups.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">
            Nothing matches “{query}”.
          </p>
        ) : (
          groups.map(({ group, entries }) => (
            <SymbolGroupRows
              key={group}
              group={group}
              entries={entries}
              selectedSet={selectedSet}
              onToggle={toggle}
            />
          ))
        )}
      </div>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setSelected([...DEFAULT_SYMBOLS])}
      >
        Reset to defaults
      </Button>
    </div>
  );
}

function SymbolGroupRows({
  group,
  entries,
  selectedSet,
  onToggle,
}: {
  group: string;
  entries: CatalogSymbol[];
  selectedSet: Set<string>;
  onToggle: (symbol: string) => void;
}) {
  return (
    <div>
      <p className="sticky top-0 z-10 border-b bg-muted/95 px-3 py-1.5 text-xs font-medium text-muted-foreground">
        {group}
      </p>
      <ul>
        {entries.map((entry) => {
          const active = selectedSet.has(entry.symbol);
          return (
            <li key={entry.symbol}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onToggle(entry.symbol)}
                className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-accent"
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded border",
                    active && "border-primary bg-primary text-primary-foreground"
                  )}
                >
                  {active ? <Check className="size-3" /> : null}
                </span>
                <span className="w-24 shrink-0 text-sm font-medium">
                  {entry.symbol}
                </span>
                <span className="truncate text-sm text-muted-foreground">
                  {entry.name}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
