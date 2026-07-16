"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { getUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"

export type AccountState = { error: string | null }

const accountSchema = z.object({
  name: z.string().trim().min(1, "Enter an account name").max(80),
  broker: z.string().trim().max(80).optional(),
  currency: z
    .string()
    .length(3)
    .transform((c) => c.toUpperCase()),
})

export async function createAccount(
  _prev: AccountState,
  formData: FormData
): Promise<AccountState> {
  const parsed = accountSchema.safeParse({
    name: formData.get("name"),
    broker: formData.get("broker") ?? undefined,
    currency: formData.get("currency") ?? "USD",
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { error } = await supabase.from("trading_accounts").insert({
    workspace_id: ctx.workspace.id,
    name: parsed.data.name,
    broker: parsed.data.broker || null,
    currency: parsed.data.currency,
  })
  if (error) return { error: "Could not create the account." }

  revalidatePath("/app/accounts")
  return { error: null }
}

export async function archiveAccount(accountId: string): Promise<AccountState> {
  const idParse = z.uuid().safeParse(accountId)
  if (!idParse.success) return { error: "Unknown account." }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { error } = await supabase
    .from("trading_accounts")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", idParse.data)
    .eq("workspace_id", ctx.workspace.id)
  if (error) return { error: "Could not archive the account." }

  revalidatePath("/app/accounts")
  return { error: null }
}
