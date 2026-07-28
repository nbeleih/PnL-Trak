"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { updatePreferences, type SettingsState } from "@/lib/settings/actions";
import { PreferencesFields } from "@/components/settings/preferences-fields";
import { Button } from "@/components/ui/button";

const initialState: SettingsState = { error: null };

type Props = {
  defaults: React.ComponentProps<typeof PreferencesFields>["defaults"];
};

export function PreferencesForm({ defaults }: Props) {
  const [state, formAction, pending] = useActionState(
    updatePreferences,
    initialState
  );

  useEffect(() => {
    if (state.saved) toast.success("Preferences saved");
  }, [state]);

  return (
    <form action={formAction} className="space-y-5 lg:max-w-2xl">
      <PreferencesFields
        defaults={defaults}
        showWeekendToggle={false}
        showSymbolPicker
      />
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Saving…" : "Save preferences"}
      </Button>
    </form>
  );
}
