"use client";

import { useActionState, useState } from "react";

import { parseImport, type ImportActionState } from "@/lib/import/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const initialState: ImportActionState = { error: null };

const EXAMPLE = `I took four trades last week. On July 6 I took a NAS100 long and profited $120 — clean sweep of the lows. On Tuesday I hit my stop on gold and lost $70, chased it. On July 10 I hit take profit on US30 for +$150 after the reclaim. Friday breakeven on oil.`;

export function ImportForm({ defaultText }: { defaultText?: string }) {
  const [state, formAction, pending] = useActionState(parseImport, initialState);
  // Minted once per form instance; resubmits reuse the same import.
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  return (
    <form action={formAction} className="space-y-4 lg:max-w-3xl">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <div className="space-y-2">
        <Label htmlFor="sourceText">Describe your trades</Label>
        <Textarea
          id="sourceText"
          name="sourceText"
          required
          rows={7}
          minLength={10}
          maxLength={8000}
          placeholder={EXAMPLE}
          defaultValue={state.sourceText ?? defaultText ?? ""}
          className="text-sm"
        />
        <p className="text-xs text-muted-foreground">
          One or many trades, any wording — dates like “last Tuesday” are
          resolved in your timezone. Nothing is saved until you review and
          confirm.
        </p>
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Extracting trades…" : "Extract trades"}
      </Button>
    </form>
  );
}
