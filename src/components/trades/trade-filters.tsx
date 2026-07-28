"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Props = {
  defaults: { symbol: string; direction: string; outcome: string };
  /**
   * The user's configured instruments, plus whatever the current filter
   * points at — so a bookmarked filter on a since-removed instrument still
   * shows what it is filtering by.
   */
  symbols: string[];
};

export function TradeFiltersBar({ defaults, symbols }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const options =
    defaults.symbol && !symbols.includes(defaults.symbol)
      ? [defaults.symbol, ...symbols]
      : symbols;

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams);
    if (value && value !== "all") params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.replace(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        items={{
          all: "All symbols",
          ...Object.fromEntries(options.map((s) => [s, s])),
        }}
        defaultValue={defaults.symbol || "all"}
        onValueChange={(v) => setParam("symbol", v ?? "all")}
      >
        <SelectTrigger className="h-9 w-32" aria-label="Filter by symbol">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All symbols</SelectItem>
          {options.map((s) => (
            <SelectItem key={s} value={s}>
              {s}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        items={{ all: "All dirs", long: "Long", short: "Short" }}
        defaultValue={defaults.direction}
        onValueChange={(v) => setParam("direction", v ?? "all")}
      >
        <SelectTrigger className="h-9 w-28" aria-label="Filter by direction">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All dirs</SelectItem>
          <SelectItem value="long">Long</SelectItem>
          <SelectItem value="short">Short</SelectItem>
        </SelectContent>
      </Select>
      <Select
        items={{
          all: "All outcomes",
          take_profit: "Take profit",
          stop_loss: "Stop loss",
          partial_profit: "Partial profit",
          breakeven: "Breakeven",
          manual_close: "Manual close",
          open: "Open",
          cancelled: "Cancelled",
        }}
        defaultValue={defaults.outcome}
        onValueChange={(v) => setParam("outcome", v ?? "all")}
      >
        <SelectTrigger className="h-9 w-36" aria-label="Filter by outcome">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All outcomes</SelectItem>
          <SelectItem value="take_profit">Take profit</SelectItem>
          <SelectItem value="stop_loss">Stop loss</SelectItem>
          <SelectItem value="partial_profit">Partial profit</SelectItem>
          <SelectItem value="breakeven">Breakeven</SelectItem>
          <SelectItem value="manual_close">Manual close</SelectItem>
          <SelectItem value="open">Open</SelectItem>
          <SelectItem value="cancelled">Cancelled</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
