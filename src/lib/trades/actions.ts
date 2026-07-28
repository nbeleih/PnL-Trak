"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { getUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"
import {
  computeRMultiple,
  normalizePnl,
  outcomePnlConflict,
} from "@/lib/analytics/metrics"
import { safeReturnPath, withReturnPath } from "@/lib/nav/return-path"
import { tradeFormSchema, type TradeFormValues } from "@/lib/trades/schema"
import type { TablesInsert } from "@/lib/database.types"

export type TradeActionState = {
  error: string | null
  /** Populated when the trade needs explicit confirmation before saving. */
  warning?: string | null
  /**
   * Echo of the submitted fields. React 19 resets uncontrolled form inputs
   * after an action completes, so on error/warning we return what the user
   * typed and the form re-applies it via defaultValue.
   */
  values?: Record<string, string>
  /** Changes on every echo so the form remounts with the echoed values. */
  nonce?: number
}

function echoValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {}
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") values[key] = value
  }
  return values
}

/** The form's `returnPath`, re-validated here since form fields are forgeable. */
function returnPathOf(formData: FormData) {
  const value = formData.get("returnPath")
  return safeReturnPath(typeof value === "string" ? value : undefined)
}

function formToValues(formData: FormData) {
  const raw: Record<string, FormDataEntryValue | undefined> = {}
  for (const key of [
    "tradeDate",
    "symbol",
    "direction",
    "outcome",
    "pnlAmount",
    "pnlKind",
    "fees",
    "riskAmount",
    "entryPrice",
    "exitPrice",
    "stopPrice",
    "targetPrice",
    "positionSize",
    "entryTime",
    "exitTime",
    "accountId",
    "setupName",
    "strategyName",
    "notes",
    "followedRules",
    "emotionBefore",
    "emotionDuring",
    "confidence",
    "confirmConflict",
  ]) {
    const value = formData.get(key)
    raw[key] = value === null ? undefined : value
  }
  return tradeFormSchema.safeParse(raw)
}

/** Combines a trade date and "HH:mm" into an ISO timestamp in the user's timezone. */
function toTimestamp(
  tradeDate: string,
  time: string | undefined,
  timezone: string
): string | null {
  if (!time || !/^\d{2}:\d{2}$/.test(time)) return null
  // Interpret the wall-clock time in the user's timezone.
  const naive = new Date(`${tradeDate}T${time}:00Z`)
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    timeZoneName: "longOffset",
  })
  const offsetPart = formatter
    .formatToParts(naive)
    .find((p) => p.type === "timeZoneName")?.value
  const match = offsetPart?.match(/GMT([+-]\d{2}):?(\d{2})?/)
  if (!match) return naive.toISOString()
  const offset = `${match[1]}:${match[2] ?? "00"}`
  return new Date(`${tradeDate}T${time}:00${offset}`).toISOString()
}

async function buildTradeRow(
  values: TradeFormValues
): Promise<
  | { error: string; warning?: string }
  | { row: TablesInsert<"trades">; setupName?: string }
> {
  const ctx = await getUserContext()
  const supabase = await createClient()

  const netPnl = normalizePnl(values.pnlAmount, values.pnlKind)

  const conflict = outcomePnlConflict(values.outcome, netPnl)
  if (conflict && values.confirmConflict !== "true") {
    return { error: "confirm_required", warning: conflict }
  }

  // account_id must belong to the caller's workspace (FKs alone don't
  // enforce cross-table workspace consistency).
  if (values.accountId) {
    const { data: account } = await supabase
      .from("trading_accounts")
      .select("id")
      .eq("id", values.accountId)
      .eq("workspace_id", ctx.workspace.id)
      .maybeSingle()
    if (!account) return { error: "Unknown trading account." }
  }

  let strategyId: string | null = null
  if (values.strategyName) {
    const { data: strategy, error } = await supabase
      .from("strategies")
      .upsert(
        { workspace_id: ctx.workspace.id, name: values.strategyName },
        { onConflict: "workspace_id,name" }
      )
      .select("id")
      .single()
    if (error) return { error: "Could not save the strategy." }
    strategyId = strategy.id
  }

  const fees = values.fees ?? 0
  const row: TablesInsert<"trades"> = {
    workspace_id: ctx.workspace.id,
    created_by: ctx.userId,
    account_id: values.accountId ?? null,
    strategy_id: strategyId,
    trade_date: values.tradeDate,
    entry_time: toTimestamp(values.tradeDate, values.entryTime, ctx.preferences.timezone),
    exit_time: toTimestamp(values.tradeDate, values.exitTime, ctx.preferences.timezone),
    symbol: values.symbol,
    direction: values.direction,
    outcome: values.outcome,
    entry_price: values.entryPrice ?? null,
    exit_price: values.exitPrice ?? null,
    stop_price: values.stopPrice ?? null,
    target_price: values.targetPrice ?? null,
    position_size: values.positionSize ?? null,
    // The entered amount is NET P&L; gross is derived when fees are known.
    net_pnl: netPnl,
    fees,
    gross_pnl: fees !== 0 ? Math.round((netPnl + fees) * 100) / 100 : netPnl,
    currency: ctx.preferences.default_currency,
    risk_amount: values.riskAmount ?? null,
    r_multiple: computeRMultiple(netPnl, values.riskAmount ?? null),
    notes: values.notes?.trim() ? values.notes.trim() : null,
    followed_rules:
      values.followedRules === "unset" ? null : values.followedRules === "yes",
    emotion_before: values.emotionBefore || null,
    emotion_during: values.emotionDuring || null,
    confidence: values.confidence ?? null,
    import_source: "manual",
  }

  return { row, setupName: values.setupName || undefined }
}

async function linkSetup(tradeId: string, setupName: string) {
  const ctx = await getUserContext()
  const supabase = await createClient()
  const { data: setup } = await supabase
    .from("trade_setups")
    .upsert(
      { workspace_id: ctx.workspace.id, name: setupName },
      { onConflict: "workspace_id,name" }
    )
    .select("id")
    .single()
  if (setup) {
    await supabase
      .from("trade_setup_links")
      .upsert({ trade_id: tradeId, setup_id: setup.id, is_primary: true })
  }
}

export async function createTrade(
  _prev: TradeActionState,
  formData: FormData
): Promise<TradeActionState> {
  const parsed = formToValues(formData)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message, values: echoValues(formData), nonce: Date.now() }
  }

  const built = await buildTradeRow(parsed.data)
  if ("error" in built) {
    if (built.error === "confirm_required") {
      return { error: null, warning: built.warning, values: echoValues(formData), nonce: Date.now() }
    }
    return { error: built.error, values: echoValues(formData), nonce: Date.now() }
  }

  const supabase = await createClient()
  const { data: trade, error } = await supabase
    .from("trades")
    .insert(built.row)
    .select("id")
    .single()
  if (error || !trade) {
    return {
      error: "Could not save the trade. Please try again.",
      values: echoValues(formData), nonce: Date.now(),    }
  }

  if (built.setupName) {
    await linkSetup(trade.id, built.setupName)
  }

  revalidatePath("/app", "layout")
  redirect(withReturnPath(`/app/trades/${trade.id}?created=1`, returnPathOf(formData)))
}

export async function updateTrade(
  tradeId: string,
  _prev: TradeActionState,
  formData: FormData
): Promise<TradeActionState> {
  const idParse = z.uuid().safeParse(tradeId)
  if (!idParse.success) return { error: "Unknown trade." }

  const parsed = formToValues(formData)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message, values: echoValues(formData), nonce: Date.now() }
  }

  const built = await buildTradeRow(parsed.data)
  if ("error" in built) {
    if (built.error === "confirm_required") {
      return { error: null, warning: built.warning, values: echoValues(formData), nonce: Date.now() }
    }
    return { error: built.error, values: echoValues(formData), nonce: Date.now() }
  }

  const ctx = await getUserContext()
  const supabase = await createClient()

  // Ownership check: RLS also enforces this, but checking explicitly gives
  // a clean error instead of a silent no-op update.
  const { data: existing } = await supabase
    .from("trades")
    .select("id")
    .eq("id", idParse.data)
    .eq("workspace_id", ctx.workspace.id)
    .is("deleted_at", null)
    .maybeSingle()
  if (!existing) return { error: "Trade not found." }

  const {
    workspace_id: _ws,
    created_by: _cb,
    import_source: _is,
    ...updates
  } = built.row
  const { error } = await supabase
    .from("trades")
    .update(updates)
    .eq("id", idParse.data)
    .eq("workspace_id", ctx.workspace.id)
  if (error) {
    return {
      error: "Could not update the trade. Please try again.",
      values: echoValues(formData), nonce: Date.now(),    }
  }

  if (built.setupName) {
    await linkSetup(idParse.data, built.setupName)
  }

  revalidatePath("/app", "layout")
  redirect(
    withReturnPath(`/app/trades/${idParse.data}?updated=1`, returnPathOf(formData))
  )
}

export async function deleteTrade(tradeId: string): Promise<{ error: string | null }> {
  const idParse = z.uuid().safeParse(tradeId)
  if (!idParse.success) return { error: "Unknown trade." }

  const ctx = await getUserContext()
  const supabase = await createClient()

  // Soft delete keeps the record auditable; queries filter deleted_at.
  const { error } = await supabase
    .from("trades")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", idParse.data)
    .eq("workspace_id", ctx.workspace.id)
  if (error) return { error: "Could not delete the trade." }

  revalidatePath("/app", "layout")
  redirect("/app/trades?deleted=1")
}
