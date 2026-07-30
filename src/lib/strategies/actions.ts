"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { getUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"

export type StrategyActionState = { error: string | null }

const nameSchema = z.string().trim().min(1, "Enter a name").max(80)

export async function createStrategy(
  _prev: StrategyActionState,
  formData: FormData
): Promise<StrategyActionState> {
  const parsed = z
    .object({
      name: nameSchema,
      description: z.string().trim().max(2000).optional(),
    })
    .safeParse({
      name: formData.get("name"),
      description: formData.get("description") ?? undefined,
    })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { error } = await supabase.from("strategies").insert({
    workspace_id: ctx.workspace.id,
    name: parsed.data.name,
    description: parsed.data.description || null,
  })
  if (error) {
    return {
      error:
        error.code === "23505"
          ? "A strategy with that name already exists."
          : "Could not create the strategy.",
    }
  }

  revalidatePath("/app/strategies")
  return { error: null }
}

export async function createSetup(
  _prev: StrategyActionState,
  formData: FormData
): Promise<StrategyActionState> {
  const parsed = z
    .object({
      name: nameSchema,
      strategyId: z
        .uuid()
        .optional()
        .or(z.literal("none").transform(() => undefined)),
      description: z.string().trim().max(2000).optional(),
    })
    .safeParse({
      name: formData.get("name"),
      strategyId: formData.get("strategyId") ?? undefined,
      description: formData.get("description") ?? undefined,
    })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await getUserContext()
  const supabase = await createClient()

  // Cross-reference must stay inside the caller's workspace.
  if (parsed.data.strategyId) {
    const { data: strategy } = await supabase
      .from("strategies")
      .select("id")
      .eq("id", parsed.data.strategyId)
      .eq("workspace_id", ctx.workspace.id)
      .maybeSingle()
    if (!strategy) return { error: "Unknown strategy." }
  }

  const { error } = await supabase.from("trade_setups").insert({
    workspace_id: ctx.workspace.id,
    name: parsed.data.name,
    strategy_id: parsed.data.strategyId ?? null,
    description: parsed.data.description || null,
  })
  if (error) {
    return {
      error:
        error.code === "23505"
          ? "A setup with that name already exists."
          : "Could not create the setup.",
    }
  }

  revalidatePath("/app/strategies")
  return { error: null }
}

/**
 * Promotes a knowledge-base definition into a real tag so it can be attached to
 * trades and feed the dashboard. Same insert as the "Add strategy/setup" forms,
 * but takes a bare name — the strategies page calls it straight from a button.
 */
export async function addStrategyFromDefinition(
  name: string
): Promise<StrategyActionState> {
  const parsed = nameSchema.safeParse(name)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { error } = await supabase.from("strategies").insert({
    workspace_id: ctx.workspace.id,
    name: parsed.data,
  })
  if (error) {
    return {
      error:
        error.code === "23505"
          ? "A strategy with that name already exists."
          : "Could not create the strategy.",
    }
  }

  revalidatePath("/app/strategies")
  return { error: null }
}

export async function addSetupFromDefinition(
  name: string
): Promise<StrategyActionState> {
  const parsed = nameSchema.safeParse(name)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { error } = await supabase.from("trade_setups").insert({
    workspace_id: ctx.workspace.id,
    name: parsed.data,
  })
  if (error) {
    return {
      error:
        error.code === "23505"
          ? "A setup with that name already exists."
          : "Could not create the setup.",
    }
  }

  revalidatePath("/app/strategies")
  return { error: null }
}

export async function setSetupArchived(
  setupId: string,
  archived: boolean
): Promise<StrategyActionState> {
  const idParse = z.uuid().safeParse(setupId)
  if (!idParse.success) return { error: "Unknown setup." }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { error } = await supabase
    .from("trade_setups")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", idParse.data)
    .eq("workspace_id", ctx.workspace.id)
  if (error) return { error: "Could not update the setup." }

  revalidatePath("/app/strategies")
  return { error: null }
}

export async function setStrategyArchived(
  strategyId: string,
  archived: boolean
): Promise<StrategyActionState> {
  const idParse = z.uuid().safeParse(strategyId)
  if (!idParse.success) return { error: "Unknown strategy." }

  const ctx = await getUserContext()
  const supabase = await createClient()

  const { error } = await supabase
    .from("strategies")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", idParse.data)
    .eq("workspace_id", ctx.workspace.id)
  if (error) return { error: "Could not update the strategy." }

  revalidatePath("/app/strategies")
  return { error: null }
}
