"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { getUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"
import { isKnownSymbol, resolveUserSymbols } from "@/lib/trades/symbols"

export type SettingsState = { error: string | null; saved?: boolean }

const preferencesSchema = z.object({
  displayName: z.string().trim().min(1, "Enter a display name").max(80),
  timezone: z
    .string()
    .min(1)
    .refine(
      (tz) => {
        try {
          new Intl.DateTimeFormat("en-US", { timeZone: tz })
          return true
        } catch {
          return false
        }
      },
      { message: "Unknown timezone" }
    ),
  defaultCurrency: z
    .string()
    .length(3, "Use a 3-letter currency code")
    .transform((c) => c.toUpperCase()),
  weekStartsOn: z.enum(["monday", "sunday", "saturday"]),
  // Only present on forms that render the weekend switch (onboarding);
  // the settings form omits it — the calendar page owns that toggle now.
  showWeekends: z.boolean().optional(),
  // Same marker pattern: absent means "this form didn't render the picker",
  // so the stored list is left as-is rather than cleared.
  symbols: z
    .array(z.string())
    .transform((values) => values.filter(isKnownSymbol))
    .optional(),
})

function parsePreferencesForm(formData: FormData) {
  return preferencesSchema.safeParse({
    displayName: formData.get("displayName"),
    timezone: formData.get("timezone"),
    defaultCurrency: formData.get("defaultCurrency"),
    weekStartsOn: formData.get("weekStartsOn"),
    // Unchecked switches submit nothing, so presence of the marker field
    // distinguishes "off" from "not on this form".
    showWeekends:
      formData.get("weekendFieldPresent") === "1"
        ? formData.get("showWeekends") === "on"
        : undefined,
    symbols:
      formData.get("symbolFieldPresent") === "1"
        ? formData.getAll("symbols").filter((v) => typeof v === "string")
        : undefined,
  })
}

async function savePreferences(
  formData: FormData
): Promise<{ error: string | null }> {
  const parsed = parsePreferencesForm(formData)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const [profileRes, prefsRes] = await Promise.all([
    supabase
      .from("profiles")
      .update({ display_name: parsed.data.displayName })
      .eq("id", ctx.userId),
    supabase
      .from("user_preferences")
      .update({
        timezone: parsed.data.timezone,
        default_currency: parsed.data.defaultCurrency,
        week_starts_on: parsed.data.weekStartsOn,
        ...(parsed.data.showWeekends !== undefined
          ? { show_weekends: parsed.data.showWeekends }
          : {}),
        // Deselecting everything falls back to the defaults rather than
        // leaving the user with an empty symbol dropdown.
        ...(parsed.data.symbols !== undefined
          ? { symbols: resolveUserSymbols(parsed.data.symbols) }
          : {}),
      })
      .eq("user_id", ctx.userId),
  ])

  if (profileRes.error || prefsRes.error) {
    return { error: "Could not save your preferences. Please try again." }
  }
  return { error: null }
}

export async function completeOnboarding(
  _prev: SettingsState,
  formData: FormData
): Promise<SettingsState> {
  const result = await savePreferences(formData)
  if (result.error) return { error: result.error }

  const ctx = await getUserContext()
  const supabase = await createClient()

  // Optional first trading account.
  const accountName = formData.get("accountName")
  if (typeof accountName === "string" && accountName.trim().length > 0) {
    const currency = parsePreferencesForm(formData).data?.defaultCurrency ?? "USD"
    const { error } = await supabase.from("trading_accounts").insert({
      workspace_id: ctx.workspace.id,
      name: accountName.trim().slice(0, 80),
      currency,
      is_default: true,
    })
    if (error) {
      return { error: "Could not create the trading account." }
    }
  }

  const { error } = await supabase
    .from("profiles")
    .update({ onboarded_at: new Date().toISOString() })
    .eq("id", ctx.userId)
  if (error) {
    return { error: "Could not finish onboarding. Please try again." }
  }

  redirect("/app/dashboard")
}

export async function updatePreferences(
  _prev: SettingsState,
  formData: FormData
): Promise<SettingsState> {
  const result = await savePreferences(formData)
  if (result.error) return { error: result.error }
  revalidatePath("/app", "layout")
  return { error: null, saved: true }
}

/** Calendar-page weekend toggle. */
export async function setShowWeekends(
  show: boolean
): Promise<{ error: string | null }> {
  const ctx = await getUserContext()
  const supabase = await createClient()

  const { error } = await supabase
    .from("user_preferences")
    .update({ show_weekends: show })
    .eq("user_id", ctx.userId)
  if (error) return { error: "Could not update the weekend setting." }

  revalidatePath("/app", "layout")
  return { error: null }
}
