// Demo seed data for development.
// Usage: node scripts/seed.mjs you@example.com
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local.

import { createClient } from "@supabase/supabase-js"
import { readFileSync } from "node:fs"

function loadEnv() {
  try {
    for (const line of readFileSync(".env.local", "utf8").split("\n")) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/)
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2]
    }
  } catch {
    // .env.local optional when vars are already exported
  }
}
loadEnv()

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const secret = process.env.SUPABASE_SECRET_KEY
const email = process.argv[2]

if (!url || !secret) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY")
  process.exit(1)
}
if (!email) {
  console.error("Usage: node scripts/seed.mjs <existing-user-email>")
  process.exit(1)
}

const admin = createClient(url, secret, { auth: { persistSession: false } })

function isoDaysAgo(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}

async function main() {
  const { data: users, error: userErr } = await admin.auth.admin.listUsers()
  if (userErr) throw userErr
  const user = users.users.find((u) => u.email === email)
  if (!user) throw new Error(`No user with email ${email} — sign up first.`)

  const { data: membership } = await admin
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1)
    .single()
  if (!membership) throw new Error("User has no workspace.")
  const ws = membership.workspace_id

  // Seeded trades used to leave account_id null, which hid every one of them
  // behind any account filter (`.eq` never matches NULL). Same precedence as
  // defaultAccountId() in src/lib/trades/accounts.ts and migration 0018.
  const { data: accounts } = await admin
    .from("trading_accounts")
    .select("id")
    .eq("workspace_id", ws)
    .is("archived_at", null)
    .order("is_default", { ascending: false })
    .order("created_at")
  const accountId = accounts?.[0]?.id ?? null

  // Strategy + setups
  const { data: strategy } = await admin
    .from("strategies")
    .upsert(
      { workspace_id: ws, name: "Liquidity Sweep Model", description: "Sweep of a key level, displacement, entry on the reclaim." },
      { onConflict: "workspace_id,name" }
    )
    .select("id")
    .single()

  const setupNames = ["A+ Long", "Liquidity Sweep Long", "Breakdown Short", "News Fade"]
  const setups = {}
  for (const name of setupNames) {
    const { data } = await admin
      .from("trade_setups")
      .upsert(
        { workspace_id: ws, name, strategy_id: strategy?.id ?? null },
        { onConflict: "workspace_id,name" }
      )
      .select("id, name")
      .single()
    setups[name] = data.id
  }

  // Knowledge base
  const knowledge = [
    { entry_type: "acronym", title: "FVG", body: "FVG means Fair Value Gap — a three-candle imbalance left by displacement." },
    { entry_type: "acronym", title: "LOD", body: "LOD means Low of Day." },
    { entry_type: "setup_definition", title: "A+ Long", body: "A+ Long requires a liquidity sweep, displacement through structure, and a reclaim entry. Skip when price sits directly below higher-timeframe resistance." },
    { entry_type: "trading_rule", title: "Max 3 trades per day", body: "Stop trading after three trades regardless of outcome." },
    { entry_type: "mistake_definition", title: "Chasing", body: "Entering late after the move has left the zone, usually from FOMO." },
  ]
  for (const entry of knowledge) {
    await admin.from("knowledge_entries").insert({
      workspace_id: ws,
      created_by: user.id,
      ...entry,
    })
  }

  // Trades across ~3 weeks (mix of outcomes, symbols, rule adherence)
  const trades = [
    { d: 18, sym: "US30", dir: "long", out: "take_profit", pnl: 150, risk: 50, setup: "A+ Long", rules: true, notes: "Clean sweep of LOD, displacement, entered on reclaim. FVG filled." },
    { d: 18, sym: "US30", dir: "short", out: "stop_loss", pnl: -50, risk: 50, setup: "Breakdown Short", rules: false, notes: "Chased the breakdown late. Classic chasing mistake." },
    { d: 17, sym: "NAS100", dir: "long", out: "take_profit", pnl: 220, risk: 80, setup: "Liquidity Sweep Long", rules: true, notes: "Swept Asia low into HTF demand." },
    { d: 15, sym: "US30", dir: "long", out: "breakeven", pnl: 0, risk: 60, setup: "A+ Long", rules: true, notes: "Moved stop to entry after partial. Choppy lunch session." },
    { d: 14, sym: "XAUUSD", dir: "short", out: "take_profit", pnl: 95, risk: 40, setup: "News Fade", rules: true, notes: "Faded the CPI spike back into the range." },
    { d: 13, sym: "NAS100", dir: "long", out: "stop_loss", pnl: -85, risk: 85, setup: "Liquidity Sweep Long", rules: false, notes: "Took the setup below HTF resistance — rule violation. Felt FOMO after missing the first leg." },
    { d: 11, sym: "US30", dir: "long", out: "take_profit", pnl: 130, risk: 45, setup: "A+ Long", rules: true, notes: "Textbook. Patient entry at the FVG." },
    { d: 10, sym: "US30", dir: "short", out: "manual_close", pnl: 40, risk: 50, setup: "Breakdown Short", rules: true, notes: "Closed early ahead of FOMC." },
    { d: 8, sym: "NAS100", dir: "long", out: "stop_loss", pnl: -90, risk: 90, setup: "A+ Long", rules: true, notes: "Valid setup, market swept both sides. No mistake, just a loss." },
    { d: 7, sym: "US30", dir: "long", out: "take_profit", pnl: 175, risk: 55, setup: "Liquidity Sweep Long", rules: true, notes: "Sweep + reclaim of overnight low." },
    { d: 4, sym: "XAUUSD", dir: "long", out: "stop_loss", pnl: -45, risk: 45, setup: "News Fade", rules: false, notes: "Revenge traded after the earlier stop. Tired and distracted." },
    { d: 3, sym: "US30", dir: "long", out: "take_profit", pnl: 160, risk: 50, setup: "A+ Long", rules: true, notes: "Waited for the reclaim this time. Calm, followed the checklist." },
  ]

  for (const t of trades) {
    const { data: trade, error } = await admin
      .from("trades")
      .insert({
        workspace_id: ws,
        created_by: user.id,
        account_id: accountId,
        trade_date: isoDaysAgo(t.d),
        symbol: t.sym,
        direction: t.dir,
        outcome: t.out,
        net_pnl: t.pnl,
        gross_pnl: t.pnl,
        currency: "USD",
        risk_amount: t.risk,
        r_multiple: t.risk ? Math.round((t.pnl / t.risk) * 10000) / 10000 : null,
        followed_rules: t.rules,
        strategy_id: strategy?.id ?? null,
        notes: t.notes,
        import_source: "seed",
      })
      .select("id")
      .single()
    if (error) throw error
    await admin.from("trade_setup_links").insert({
      trade_id: trade.id,
      setup_id: setups[t.setup],
      is_primary: true,
    })
  }

  // Daily journals, including a no-trade day
  const journals = [
    { d: 18, plan: "Look for sweep of LOD into demand.", review: "Great start, then chased a short. Stick to the checklist.", lessons: "One good trade is enough.", rules: false, rating: 3 },
    { d: 13, plan: "NQ gap fill idea.", review: "Broke the HTF resistance rule. FOMO after missing the first leg.", lessons: "If the level is overhead, skip it.", rules: false, rating: 2 },
    { d: 6, plan: "No trading today — travel day.", review: "Stayed flat as planned.", lessons: "Rest is a position.", rules: true, rating: 5 },
    { d: 3, plan: "Only A+ longs, max 3 trades.", review: "Followed the plan exactly.", lessons: "Patience at the FVG pays.", rules: true, rating: 5 },
  ]
  for (const j of journals) {
    await admin.from("daily_journals").upsert(
      {
        workspace_id: ws,
        created_by: user.id,
        journal_date: isoDaysAgo(j.d),
        premarket_plan: j.plan,
        eod_review: j.review,
        lessons_learned: j.lessons,
        followed_rules: j.rules,
        daily_rating: j.rating,
      },
      { onConflict: "workspace_id,journal_date" }
    )
  }

  console.log(`Seeded ${trades.length} trades, ${journals.length} journals, ${knowledge.length} knowledge entries for ${email}`)
}

main().catch((err) => {
  console.error(err.message ?? err)
  process.exit(1)
})
