"use client";

import { useActionState } from "react";

import { completeOnboarding, type SettingsState } from "@/lib/settings/actions";
import { PreferencesFields } from "@/components/settings/preferences-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: SettingsState = { error: null };

type Props = {
  defaults: React.ComponentProps<typeof PreferencesFields>["defaults"];
};

export function OnboardingForm({ defaults }: Props) {
  const [state, formAction, pending] = useActionState(
    completeOnboarding,
    initialState
  );

  return (
    <form action={formAction} className="space-y-5">
      <PreferencesFields defaults={defaults} detectTimezone />

      <div className="space-y-2">
        <Label htmlFor="accountName">First trading account (optional)</Label>
        <Input
          id="accountName"
          name="accountName"
          maxLength={80}
          placeholder="e.g. ISL_ or ECN_"
        />
        <p className="text-xs text-muted-foreground">
          You can add more accounts later.
        </p>
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Setting up…" : "Start journaling"}
      </Button>
    </form>
  );
}
