"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import type { TradeActionState } from "@/lib/trades/actions";
import { tradeSymbolValues } from "@/lib/trades/schema";
import { Button } from "@/components/ui/button";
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
const pnlKindItems = {
  signed: "+/- amount",
  profit: "Profit of",
  loss: "Loss of",
};
const followedRulesItems = {
  unset: "Not tracked",
  yes: "Yes",
  no: "No",
};

const symbolItems = Object.fromEntries(tradeSymbolValues.map((s) => [s, s]));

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
  mode: "quick" | "full";
  submitLabel: string;
};

const initialState: TradeActionState = { error: null };

export function TradeForm({
  action,
  defaults: baseDefaults,
  accounts,
  mode,
  submitLabel,
}: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [showAdvanced, setShowAdvanced] = useState(mode === "full");

  // After an error/warning round trip, React resets the form; the action
  // echoes what was typed so nothing the user entered is lost.
  const defaults: TradeFormDefaults = state.values
    ? { ...baseDefaults, ...state.values }
    : baseDefaults;

  return (
    <form
      key={state.nonce ?? 0}
      action={formAction}
      className="space-y-5 lg:max-w-2xl"
    >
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
            <SelectContent>
              {tradeSymbolValues.map((s) => (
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
          <Select name="pnlKind" items={pnlKindItems} defaultValue="signed">
            <SelectTrigger className="w-32 shrink-0" aria-label="P&L sign">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="signed">+/- amount</SelectItem>
              <SelectItem value="profit">Profit of</SelectItem>
              <SelectItem value="loss">Loss of</SelectItem>
            </SelectContent>
          </Select>
          <Input
            id="pnlAmount"
            name="pnlAmount"
            type="number"
            step="0.01"
            inputMode="decimal"
            required
            placeholder="0.00"
            defaultValue={defaults.pnlAmount}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Enter the net amount after fees. “Loss of 70” saves as −70.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="setupName">Setup</Label>
        <Input
          id="setupName"
          name="setupName"
          maxLength={80}
          placeholder="e.g. A+ Long, Liquidity Sweep"
          defaultValue={defaults.setupName}
        />
      </div>

      {accounts.length > 0 ? (
        <div className="space-y-2">
          <Label htmlFor="accountId">Account</Label>
          <Select
            name="accountId"
            items={Object.fromEntries(accounts.map((a) => [a.id, a.name]))}
            defaultValue={defaults.accountId ?? accounts[0]?.id}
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

      {!showAdvanced ? (
        <Button
          type="button"
          variant="ghost"
          className="w-full"
          onClick={() => setShowAdvanced(true)}
        >
          Show advanced fields
        </Button>
      ) : (
        <div className="space-y-5 rounded-xl border p-4">
          <p className="text-sm font-medium">Advanced</p>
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
            <Label htmlFor="strategyName">Strategy</Label>
            <Input
              id="strategyName"
              name="strategyName"
              maxLength={80}
              placeholder="e.g. ICT 2022 model"
              defaultValue={defaults.strategyName}
            />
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
      )}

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
        <Button type="submit" size="lg" className="flex-1" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
        <Button type="button" size="lg" variant="outline" asChild>
          <Link href="/app/trades">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
