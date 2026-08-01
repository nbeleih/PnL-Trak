"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ChevronUp } from "lucide-react";

import type { TradeActionState } from "@/lib/trades/actions";
import type { PnlKindChoice } from "@/lib/import/review-validation";
import { NO_ACCOUNT } from "@/lib/trades/accounts";
import { ManageSymbolsLink } from "@/components/trades/manage-symbols-link";
import { WinLossToggle } from "@/components/trades/win-loss-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TagCombobox } from "@/components/ui/tag-combobox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const outcomes = [
  { value: "take_profit", label: "Take profit" },
  { value: "stop_loss", label: "Stop loss" },
  { value: "partial_profit", label: "Partial profit" },
  { value: "breakeven", label: "Breakeven" },
  { value: "manual_close", label: "Manual close" },
  { value: "open", label: "Still open" },
  { value: "cancelled", label: "Cancelled" },
];

const outcomeItems = Object.fromEntries(
  outcomes.map((o) => [o.value, o.label])
);
const directionItems = {
  long: "Long",
  short: "Short",
  not_applicable: "N/A",
};
const followedRulesItems = {
  unset: "Not tracked",
  yes: "Yes",
  no: "No",
};

/**
 * Splits a stored, possibly-signed P&L into the two things the UI shows: an
 * unsigned amount and a Win/Loss choice. Editing a −70 trade therefore opens
 * on "70" with Loss lit, never on a minus sign the user has to notice.
 * Zero is breakeven, so it leaves the side unchosen.
 */
function splitPnl(value: string | undefined): {
  amount: string;
  kind: PnlKindChoice;
} {
  const amount = Number(value);
  if (!value || !Number.isFinite(amount))
    return { amount: value ?? "", kind: "" };
  return {
    amount: String(Math.abs(amount)),
    kind: amount === 0 ? "" : amount > 0 ? "profit" : "loss",
  };
}

export type TradeFormDefaults = Partial<{
  tradeDate: string;
  symbol: string;
  direction: string;
  outcome: string;
  pnlAmount: string;
  fees: string;
  riskAmount: string;
  entryPrice: string;
  exitPrice: string;
  stopPrice: string;
  targetPrice: string;
  positionSize: string;
  entryTime: string;
  exitTime: string;
  accountId: string;
  setupName: string;
  strategyName: string;
  notes: string;
  followedRules: string;
  emotionBefore: string;
  emotionDuring: string;
  confidence: string;
}>;

type Props = {
  action: (
    prev: TradeActionState,
    formData: FormData
  ) => Promise<TradeActionState>;
  defaults: TradeFormDefaults;
  accounts: { id: string; name: string }[];
  /** The user's configured instruments, from Preferences. */
  symbols: string[];
  /**
   * Setup / strategy names to suggest, merged from the tag tables and the
   * knowledge base. Free text is still allowed — these only prefill the
   * dropdown so existing names (and knowledge-base definitions) are one tap
   * away instead of retyped.
   */
  setupOptions?: string[];
  strategyOptions?: string[];
  mode: "quick" | "full";
  submitLabel: string;
  /**
   * Where the user was before this form — a calendar day, say. Cancel goes
   * back there, and the action carries it to the saved trade so its back
   * button does too. Null falls back to the trade list.
   */
  returnPath?: string | null;
};

const initialState: TradeActionState = { error: null };

export function TradeForm({
  action,
  defaults: baseDefaults,
  accounts,
  symbols,
  setupOptions = [],
  strategyOptions = [],
  mode,
  submitLabel,
  returnPath = null,
}: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [showAdvanced, setShowAdvanced] = useState(mode === "full");
  // P&L is the one controlled pair in this form: the amount stays unsigned and
  // the sign lives in the toggle, so both have to move together. State also
  // survives the form's remount on an error round trip.
  const [pnl, setPnl] = useState(() => splitPnl(baseDefaults.pnlAmount));
  // Nothing to pick for a breakeven 0, so only a non-zero amount demands a side.
  const sideMissing =
    pnl.kind === "" && pnl.amount !== "" && Number(pnl.amount) !== 0;

  // After an error/warning round trip, React resets the form; the action
  // echoes what was typed so nothing the user entered is lost.
  const defaults: TradeFormDefaults = state.values
    ? { ...baseDefaults, ...state.values }
    : baseDefaults;

  // Editing a trade whose instrument the user has since removed from their
  // list must still show — and keep — that instrument.
  const symbolOptions =
    defaults.symbol && !symbols.includes(defaults.symbol)
      ? [defaults.symbol, ...symbols]
      : symbols;
  const symbolItems = Object.fromEntries(symbolOptions.map((s) => [s, s]));

  return (
    <form
      key={state.nonce ?? 0}
      action={formAction}
      className="space-y-5 lg:max-w-2xl"
    >
      {/* Rides along to the action, which redirects to the saved trade with
          it, so the trip back ends where the trip started. */}
      {returnPath ? (
        <input type="hidden" name="returnPath" value={returnPath} />
      ) : null}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="tradeDate">Date</Label>
          <Input
            id="tradeDate"
            name="tradeDate"
            type="date"
            required
            defaultValue={defaults.tradeDate}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="symbol">Symbol</Label>
          <Select
            name="symbol"
            items={symbolItems}
            defaultValue={defaults.symbol}
            required
          >
            <SelectTrigger id="symbol" className="w-full">
              <SelectValue placeholder="Choose…" />
            </SelectTrigger>
            <SelectContent footer={<ManageSymbolsLink />}>
              {symbolOptions.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="direction">Direction</Label>
          <Select
            name="direction"
            items={directionItems}
            defaultValue={defaults.direction ?? "long"}
          >
            <SelectTrigger id="direction" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="long">Long</SelectItem>
              <SelectItem value="short">Short</SelectItem>
              <SelectItem value="not_applicable">N/A</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="outcome">Outcome</Label>
          <Select
            name="outcome"
            items={outcomeItems}
            defaultValue={defaults.outcome ?? "manual_close"}
          >
            <SelectTrigger id="outcome" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {outcomes.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="pnlAmount">Net P&L</Label>
        <div className="flex gap-2">
          <WinLossToggle
            value={pnl.kind}
            onChange={(kind) => setPnl((p) => ({ ...p, kind }))}
            invalid={sideMissing}
            label="Win or loss"
          />
          <Input
            id="pnlAmount"
            name="pnlAmount"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            required
            placeholder="0.00"
            value={pnl.amount}
            onChange={(e) => setPnl((p) => ({ ...p, amount: e.target.value }))}
          />
        </div>
        {/* An unset side only reaches the action on a 0 amount, where "signed"
            passes the breakeven through unchanged. */}
        <input type="hidden" name="pnlKind" value={pnl.kind || "signed"} />
        {sideMissing ? (
          <p role="alert" className="text-xs text-destructive">
            Pick Win or Loss for this trade.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Enter the net amount after fees, then pick Win or Loss — no minus
            sign needed.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="setupName">
          Setup{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <TagCombobox
          id="setupName"
          name="setupName"
          options={setupOptions}
          defaultValue={defaults.setupName ?? ""}
          placeholder="e.g. A+ Long, Liquidity Sweep"
        />
        <p className="text-xs text-muted-foreground">
          The specific pattern you took. Pick one you&apos;ve used before or
          defined in your knowledge base — or type a new one.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="strategyName">
          Strategy{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <TagCombobox
          id="strategyName"
          name="strategyName"
          options={strategyOptions}
          defaultValue={defaults.strategyName ?? ""}
          placeholder="e.g. ICT 2022 model"
        />
        <p className="text-xs text-muted-foreground">
          The overall playbook this trade belongs to — it groups your setups.
        </p>
      </div>

      {accounts.length > 0 ? (
        <div className="space-y-2">
          <Label htmlFor="accountId">Account</Label>
          {/*
            The caller resolves the default (the account being filtered, else
            the workspace default). Falling back to NO_ACCOUNT rather than
            accounts[0] matters on the edit form: a trade with no account would
            otherwise silently adopt the oldest one the next time it was saved.
          */}
          <Select
            name="accountId"
            items={{
              ...Object.fromEntries(accounts.map((a) => [a.id, a.name])),
              [NO_ACCOUNT]: "No account",
            }}
            defaultValue={defaults.accountId ?? NO_ACCOUNT}
          >
            <SelectTrigger id="accountId" className="w-full">
              <SelectValue placeholder="Select account" />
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
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          name="notes"
          rows={4}
          maxLength={10000}
          placeholder="What did you see? What was the plan?"
          defaultValue={defaults.notes}
        />
      </div>

      <Button
        type="button"
        variant="ghost"
        className={cn("w-full", showAdvanced && "hidden")}
        onClick={() => setShowAdvanced(true)}
        aria-expanded={showAdvanced}
        aria-controls="advanced-fields"
      >
        Show advanced fields
      </Button>
      {/*
        Hidden rather than unmounted: collapsing must not quietly discard
        entry times, prices, or emotions the user already filled in —
        unmounted inputs leave the DOM and never reach the FormData.
      */}
      <div
        id="advanced-fields"
        className={cn(
          "space-y-5 rounded-xl border p-4",
          !showAdvanced && "hidden"
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Advanced</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowAdvanced(false)}
            aria-expanded={showAdvanced}
            aria-controls="advanced-fields"
          >
            <ChevronUp className="size-4" aria-hidden />
            Hide
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="entryTime">Entry time</Label>
            <Input
              id="entryTime"
              name="entryTime"
              type="time"
              defaultValue={defaults.entryTime}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="exitTime">Exit time</Label>
            <Input
              id="exitTime"
              name="exitTime"
              type="time"
              defaultValue={defaults.exitTime}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="entryPrice">Entry price</Label>
            <Input
              id="entryPrice"
              name="entryPrice"
              type="number"
              step="any"
              inputMode="decimal"
              defaultValue={defaults.entryPrice}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="exitPrice">Exit price</Label>
            <Input
              id="exitPrice"
              name="exitPrice"
              type="number"
              step="any"
              inputMode="decimal"
              defaultValue={defaults.exitPrice}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="stopPrice">Stop price</Label>
            <Input
              id="stopPrice"
              name="stopPrice"
              type="number"
              step="any"
              inputMode="decimal"
              defaultValue={defaults.stopPrice}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="targetPrice">Target price</Label>
            <Input
              id="targetPrice"
              name="targetPrice"
              type="number"
              step="any"
              inputMode="decimal"
              defaultValue={defaults.targetPrice}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="positionSize">Size</Label>
            <Input
              id="positionSize"
              name="positionSize"
              type="number"
              step="any"
              inputMode="decimal"
              defaultValue={defaults.positionSize}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fees">Fees</Label>
            <Input
              id="fees"
              name="fees"
              type="number"
              step="0.01"
              inputMode="decimal"
              defaultValue={defaults.fees}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="riskAmount">Risk ($)</Label>
            <Input
              id="riskAmount"
              name="riskAmount"
              type="number"
              step="0.01"
              inputMode="decimal"
              defaultValue={defaults.riskAmount}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confidence">Confidence (1–5)</Label>
            <Input
              id="confidence"
              name="confidence"
              type="number"
              min={1}
              max={5}
              defaultValue={defaults.confidence}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="followedRules">Followed your rules?</Label>
          <Select
            name="followedRules"
            items={followedRulesItems}
            defaultValue={defaults.followedRules ?? "unset"}
          >
            <SelectTrigger id="followedRules" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="unset">Not tracked</SelectItem>
              <SelectItem value="yes">Yes</SelectItem>
              <SelectItem value="no">No</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="emotionBefore">Emotion before</Label>
            <Input
              id="emotionBefore"
              name="emotionBefore"
              maxLength={120}
              placeholder="calm, FOMO…"
              defaultValue={defaults.emotionBefore}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="emotionDuring">Emotion during</Label>
            <Input
              id="emotionDuring"
              name="emotionDuring"
              maxLength={120}
              placeholder="patient, anxious…"
              defaultValue={defaults.emotionDuring}
            />
          </div>
        </div>
      </div>

      {state.warning ? (
        <div
          role="alert"
          className="space-y-2 rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm"
        >
          <p>{state.warning}</p>
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" name="confirmConflict" value="true" />
            Save anyway — the values are correct
          </label>
        </div>
      ) : (
        <input type="hidden" name="confirmConflict" value="false" />
      )}

      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <div className="sticky bottom-20 flex gap-3 bg-background/95 py-2 lg:bottom-0 lg:py-3">
        <Button
          type="submit"
          size="lg"
          className="flex-1"
          disabled={pending || sideMissing}
        >
          {pending ? "Saving…" : submitLabel}
        </Button>
        <Button type="button" size="lg" variant="outline" asChild>
          <Link href={returnPath ?? "/app/trades"}>Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
