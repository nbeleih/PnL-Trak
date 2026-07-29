import { redirect } from "next/navigation";

import { getUserContext } from "@/lib/auth/context";
import { OnboardingForm } from "./onboarding-form";

export const metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const ctx = await getUserContext();
  if (ctx.profile.onboarded_at) redirect("/app/dashboard");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-10 pt-[calc(env(safe-area-inset-top)_+_2.5rem)]">
      <div className="mb-6 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome to PnL Trak
        </h1>
        <p className="text-sm text-muted-foreground">
          A few quick preferences and you&apos;re in. Everything can be changed
          later in Settings.
        </p>
      </div>
      <OnboardingForm
        defaults={{
          displayName: ctx.profile.display_name,
          timezone: ctx.preferences.timezone,
          defaultCurrency: ctx.preferences.default_currency,
          weekStartsOn: ctx.preferences.week_starts_on,
          showWeekends: ctx.preferences.show_weekends,
        }}
      />
    </main>
  );
}
