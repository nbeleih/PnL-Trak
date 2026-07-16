import { requireOnboarded } from "@/lib/auth/context";
import { PreferencesForm } from "./preferences-form";

export const metadata = { title: "Preferences" };

export default async function PreferencesPage() {
  const ctx = await requireOnboarded();

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Preferences</h1>
        <p className="text-sm text-muted-foreground">
          These control dates, currency, and the calendar layout.
        </p>
      </div>
      <PreferencesForm
        defaults={{
          displayName: ctx.profile.display_name,
          timezone: ctx.preferences.timezone,
          defaultCurrency: ctx.preferences.default_currency,
          weekStartsOn: ctx.preferences.week_starts_on,
          showWeekends: ctx.preferences.show_weekends,
        }}
      />
    </div>
  );
}
