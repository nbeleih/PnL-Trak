import { getUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"

const COLUMNS = [
  "trade_date",
  "symbol",
  "direction",
  "outcome",
  "net_pnl",
  "gross_pnl",
  "fees",
  "currency",
  "risk_amount",
  "r_multiple",
  "entry_price",
  "exit_price",
  "position_size",
  "followed_rules",
  "notes",
] as const

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return ""
  const s = String(value)
  // Prefix formula-triggering characters so exports are safe in Excel.
  const guarded = /^[=+\-@]/.test(s) ? `'${s}` : s
  return /[",\n]/.test(guarded) ? `"${guarded.replaceAll('"', '""')}"` : guarded
}

export async function GET() {
  const ctx = await getUserContext()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("trades")
    .select(COLUMNS.join(","))
    .eq("workspace_id", ctx.workspace.id)
    .is("deleted_at", null)
    .order("trade_date", { ascending: true })

  if (error) {
    return new Response("Export failed", { status: 500 })
  }

  const rows = (data ?? []) as unknown as Record<string, unknown>[]
  const csv = [
    COLUMNS.join(","),
    ...rows.map((row) => COLUMNS.map((c) => csvEscape(row[c])).join(",")),
  ].join("\n")

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pnl-trak-trades.csv"`,
    },
  })
}
