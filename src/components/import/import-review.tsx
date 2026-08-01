"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { AlertTriangle, Copy } from "lucide-react";
import { toast } from "sonner";

import { confirmImport } from "@/lib/import/actions";
import {
  validateReviewRows,
  type PnlKindChoice,
} from "@/lib/import/review-validation";
import { normalizePnl } from "@/lib/analytics/metrics";
import { NO_ACCOUNT } from "@/lib/trades/accounts";
import { tradeDirectionValues, tradeOutcomeValues } from "@/lib/trades/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ManageSymbolsLink } from "@/components/trades/manage-symbols-link";
import { WinLossToggle } from "@/components/trades/win-loss-toggle";
import { cn } from "@/lib/utils";

const OUTCOME_ITEMS: Record<string, string> = {
  take_profit: "Take profit",
  stop_loss: "Stop loss",
  partial_profit: "Partial profit",
  breakeven: "Breakeven",
  manual_close: "Manual close",
  open: "Still open",
  cancelled: "Cancelled",
};
const DIRECTION_ITEMS: Record<string, string> = {
  long: "Long",
  short: "Short",
  not_applicable: "N/A",
};

export type ReviewRecord = {
  recordId: string;
  sourceTextFragment: string | null;
  tradeDate: string | null;
  symbol: string | null;
  direction: string | null;
  outcome: string | null;
  pnlAmount: number | null;
  setupName: string;
  notes: string;
  confidence: number | null;
  lowConfidenceFields: string[];
  warnings: string[];
  duplicate:
    | { kind: "existing"; tradeId: string }
    | { kind: "within_import"; recordIndex: number }
    | null;
};

type EditableRecord = {
  include: boolean;
  tradeDate: string;
  symbol: string;
  direction: string;
  outcome: string;
  /** Magnitude only — the sign comes from `pnlKind`. */
  netPnl: string;
  pnlKind: PnlKindChoice;
  setupName: string;
  notes: string;
};

type Props = {
  importId: string;
  records: ReviewRecord[];
  unresolvedQuestions: string[];
  importWarnings: string[];
  /** The user's configured instruments, from Preferences. */
  symbols: string[];
  accounts: { id: string; name: string }[];
  /** Resolved by the caller: the workspace's default account, if any. */
  defaultAccountId: string | null;
};

export function ImportReview({
  importId,
  records,
  unresolvedQuestions,
  importWarnings,
  symbols,
  accounts,
  defaultAccountId,
}: Props) {
  const symbolItems = Object.fromEntries(symbols.map((s) => [s, s]));
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Batch-level: this import used to leave account_id null on every row, which
  // made the imported trades invisible under any account filter.
  const [accountId, setAccountId] = useState(defaultAccountId ?? NO_ACCOUNT);
  const [edits, setEdits] = useState<EditableRecord[]>(() =>
    records.map((record) => ({
      // Duplicates start unchecked so they need an explicit opt-in.
      include: record.duplicate === null,
      tradeDate: record.tradeDate ?? "",
      symbol: record.symbol ?? "",
      direction: record.direction ?? "long",
      outcome: record.outcome ?? "manual_close",
      // Show the amount unsigned; the sign moves to the Win/Loss toggle.
      netPnl:
        record.pnlAmount !== null ? String(Math.abs(record.pnlAmount)) : "",
      // Seed the toggle from whatever the AI parsed. A null or zero amount
      // leaves it unset: zero is breakeven, and null is a genuine unknown
      // the user has to resolve.
      pnlKind:
        record.pnlAmount === null || record.pnlAmount === 0
          ? ""
          : record.pnlAmount > 0
            ? "profit"
            : "loss",
      setupName: record.setupName,
      notes: record.notes,
    }))
  );
  /**
   * Errors stay hidden until the first save attempt, then track edits live —
   * so a row's outline clears the moment it's fixed, without waiting for
   * another failed save.
   */
  const [showErrors, setShowErrors] = useState(false);

  function update(index: number, patch: Partial<EditableRecord>) {
    setEdits((prev) =>
      prev.map((record, i) => (i === index ? { ...record, ...patch } : record))
    );
  }

  const includedCount = edits.filter((e) => e.include).length;
  const validation = useMemo(() => validateReviewRows(edits), [edits]);
  const errors = showErrors ? validation.errors : {};

  function onConfirm() {
    // Every problem surfaces at once — no fix-one-save-repeat loop.
    if (validation.message) {
      setShowErrors(true);
      return;
    }

    startTransition(async () => {
      const result = await confirmImport(importId, {
        records: edits.map((edit, index) => ({
          recordId: records[index].recordId,
          include: edit.include,
          tradeDate: edit.tradeDate,
          symbol: edit.symbol,
          direction: edit.direction,
          outcome: edit.outcome,
          // Same helper the single-trade form uses, so "Loss of 70" is
          // stored as -70 identically on both paths.
          netPnl: normalizePnl(Number(edit.netPnl), edit.pnlKind || "signed"),
          setupName: edit.setupName,
          notes: edit.notes,
        })),
        accountId: accountId === NO_ACCOUNT ? null : accountId,
      });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(
        `Imported ${result.confirmed} trade${result.confirmed === 1 ? "" : "s"}.`
      );
      router.refresh();
    });
  }

  const low = (record: ReviewRecord, field: string) =>
    record.lowConfidenceFields.includes(field);
  const highlight = "ring-2 ring-amber-500/60";
  // A blocking error outranks the amber "the AI wasn't sure" hint.
  const errorRing = "border-destructive ring-2 ring-destructive";

  return (
    <div className="space-y-4 lg:max-w-3xl">
      {(unresolvedQuestions.length > 0 || importWarnings.length > 0) && (
        <div className="space-y-1 rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 text-sm">
          {[...unresolvedQuestions, ...importWarnings].map((item, i) => (
            <p key={i} className="flex gap-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              {item}
            </p>
          ))}
        </div>
      )}

      {/*
        Above the records, not in the footer: it governs everything below it,
        so it has to be read before the user starts scrolling through trades.
      */}
      {accounts.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
          <Label htmlFor="import-account" className="shrink-0">
            Save to account
          </Label>
          <Select
            items={{
              ...Object.fromEntries(accounts.map((a) => [a.id, a.name])),
              [NO_ACCOUNT]: "No account",
            }}
            value={accountId}
            onValueChange={(next) => setAccountId(next ?? NO_ACCOUNT)}
          >
            <SelectTrigger id="import-account" className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.name}
                </SelectItem>
              ))}
              <SelectItem value={NO_ACCOUNT}>No account</SelectItem>
            </SelectContent>
          </Select>
          <p className="w-full text-xs text-muted-foreground">
            Applies to every trade in this import. You can change it per trade
            afterwards.
          </p>
        </div>
      ) : null}

      {records.map((record, index) => {
        const edit = edits[index];
        return (
          <div
            key={record.recordId}
            className={cn(
              "space-y-3 rounded-xl border p-4",
              !edit.include && "opacity-60"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <label className="flex items-center gap-2 font-medium">
                <Checkbox
                  checked={edit.include}
                  onCheckedChange={(checked) =>
                    update(index, { include: checked === true })
                  }
                  aria-label={`Include trade ${index + 1}`}
                />
                Trade {index + 1}
              </label>
              <div className="flex items-center gap-2">
                {record.confidence !== null ? (
                  <Badge
                    variant={record.confidence < 0.7 ? "destructive" : "secondary"}
                  >
                    {Math.round(record.confidence * 100)}% sure
                  </Badge>
                ) : null}
                {record.duplicate ? (
                  <Badge variant="destructive" className="gap-1">
                    <Copy className="size-3" aria-hidden />
                    {record.duplicate.kind === "existing"
                      ? "Possible duplicate"
                      : `Same as trade ${record.duplicate.recordIndex + 1}`}
                  </Badge>
                ) : null}
              </div>
            </div>

            {record.sourceTextFragment ? (
              <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                “{record.sourceTextFragment}”
              </p>
            ) : null}

            {record.duplicate?.kind === "existing" ? (
              <p className="text-xs text-muted-foreground">
                Looks identical to{" "}
                <Link
                  href={`/app/trades/${record.duplicate.tradeId}`}
                  className="underline underline-offset-4"
                >
                  an existing trade
                </Link>
                — include it only if it really is a separate trade.
              </p>
            ) : null}

            {record.warnings.map((warning, i) => (
              <p key={i} className="flex gap-2 text-xs text-amber-700 dark:text-amber-400">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                {warning}
              </p>
            ))}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor={`date-${index}`}>Date</Label>
                <Input
                  id={`date-${index}`}
                  type="date"
                  value={edit.tradeDate}
                  onChange={(e) => update(index, { tradeDate: e.target.value })}
                  className={cn(
                    low(record, "tradeDate") && highlight,
                    errors[index]?.tradeDate && errorRing
                  )}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`symbol-${index}`}>Symbol</Label>
                <Select
                  items={symbolItems}
                  value={edit.symbol || undefined}
                  onValueChange={(v) => v && update(index, { symbol: v })}
                >
                  <SelectTrigger
                    id={`symbol-${index}`}
                    className={cn(
                      "w-full",
                      (low(record, "symbol") || !edit.symbol) && highlight,
                      errors[index]?.symbol && errorRing
                    )}
                  >
                    <SelectValue placeholder="Choose…" />
                  </SelectTrigger>
                  <SelectContent footer={<ManageSymbolsLink />}>
                    {symbols.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`direction-${index}`}>Direction</Label>
                <Select
                  items={DIRECTION_ITEMS}
                  value={edit.direction}
                  onValueChange={(v) => v && update(index, { direction: v })}
                >
                  <SelectTrigger
                    id={`direction-${index}`}
                    className={cn("w-full", low(record, "direction") && highlight)}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {tradeDirectionValues.map((d) => (
                      <SelectItem key={d} value={d}>
                        {DIRECTION_ITEMS[d]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`outcome-${index}`}>Outcome</Label>
                <Select
                  items={OUTCOME_ITEMS}
                  value={edit.outcome}
                  onValueChange={(v) => v && update(index, { outcome: v })}
                >
                  <SelectTrigger
                    id={`outcome-${index}`}
                    className={cn("w-full", low(record, "outcome") && highlight)}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {tradeOutcomeValues.map((o) => (
                      <SelectItem key={o} value={o}>
                        {OUTCOME_ITEMS[o]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1">
                <Label htmlFor={`pnl-${index}`}>Net P&L</Label>
                <div className="flex gap-2">
                  <WinLossToggle
                    value={edit.pnlKind}
                    onChange={(pnlKind) => update(index, { pnlKind })}
                    invalid={errors[index]?.pnlKind === true}
                    label={`Win or loss for trade ${index + 1}`}
                  />
                  <Input
                    id={`pnl-${index}`}
                    type="number"
                    step="0.01"
                    min="0"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={edit.netPnl}
                    onChange={(e) => update(index, { netPnl: e.target.value })}
                    className={cn(
                      low(record, "pnlAmount") && highlight,
                      errors[index]?.netPnl && errorRing
                    )}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Enter the amount, then pick Win or Loss — no minus sign
                  needed.
                </p>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`setup-${index}`}>Setup</Label>
                <Input
                  id={`setup-${index}`}
                  maxLength={80}
                  value={edit.setupName}
                  onChange={(e) => update(index, { setupName: e.target.value })}
                  className={cn(low(record, "setupNames") && highlight)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor={`notes-${index}`}>Notes</Label>
              <Textarea
                id={`notes-${index}`}
                rows={2}
                maxLength={10000}
                value={edit.notes}
                onChange={(e) => update(index, { notes: e.target.value })}
              />
            </div>
          </div>
        );
      })}

      <div className="sticky bottom-20 bg-background/95 py-2 lg:bottom-0 lg:py-3">
        {showErrors && validation.message ? (
          // Sits inside the sticky footer so it stays on screen no matter how
          // far the offending trade is scrolled away.
          <p
            role="alert"
            className="mb-2 flex gap-2 rounded-lg border border-destructive bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{validation.message}</span>
          </p>
        ) : null}
        <Button
          size="lg"
          className="w-full"
          disabled={pending || includedCount === 0}
          onClick={onConfirm}
        >
          {pending
            ? "Saving…"
            : `Confirm & save ${includedCount} trade${includedCount === 1 ? "" : "s"}`}
        </Button>
        <p className="mt-1 text-center text-xs text-muted-foreground">
          Saved in one transaction — either every selected trade imports, or
          none do.
        </p>
      </div>
    </div>
  );
}
