"use server"

import { redirect } from "next/navigation"
import { z } from "zod"

import { getUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"

export type AccountDeleteState = { error: string | null }

/**
 * Permanently deletes the caller's account and every row they own.
 * The RPC operates strictly on auth.uid() — no target can be supplied.
 */
export async function deleteAccount(
  _prev: AccountDeleteState,
  formData: FormData
): Promise<AccountDeleteState> {
  const parsed = z
    .object({ confirmText: z.string() })
    .safeParse({ confirmText: formData.get("confirmText") })
  if (!parsed.success || parsed.data.confirmText !== "DELETE") {
    return { error: "Type DELETE (in capitals) to confirm." }
  }

  const ctx = await getUserContext()
  const supabase = await createClient()

  // Storage objects can't be removed with SQL (Supabase guards the
  // storage tables), so clear the workspace's attachments via the
  // Storage API first — as the user, under the bucket policies.
  try {
    const bucket = supabase.storage.from("attachments")
    const paths: string[] = []
    const { data: level1 } = await bucket.list(ctx.workspace.id, { limit: 100 })
    for (const entry of level1 ?? []) {
      if (entry.id) {
        paths.push(`${ctx.workspace.id}/${entry.name}`)
      } else {
        const prefix = `${ctx.workspace.id}/${entry.name}`
        const { data: level2 } = await bucket.list(prefix, { limit: 1000 })
        for (const file of level2 ?? []) {
          if (file.id) paths.push(`${prefix}/${file.name}`)
        }
      }
    }
    for (let i = 0; i < paths.length; i += 100) {
      await bucket.remove(paths.slice(i, i + 100))
    }
  } catch (error) {
    console.error("attachment cleanup failed", error)
    return { error: "Could not remove attachments — account not deleted." }
  }

  const { error } = await supabase.rpc("delete_own_account")
  if (error) {
    return {
      error:
        "Deletion failed — nothing was removed. Please try again or contact support.",
    }
  }

  // The auth user is gone; clear the local session cookies.
  await supabase.auth.signOut()
  redirect("/?deleted=1")
}
