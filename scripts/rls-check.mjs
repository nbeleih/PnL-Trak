// RLS isolation check: proves user B cannot read or write user A's data.
// Runs with the PUBLISHABLE key only — exactly what a browser could do.
//
// Usage: node scripts/rls-check.mjs
// Env (or .env.local): NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
// RLS_USER_A / RLS_PASS_A, RLS_USER_B / RLS_PASS_B (both must exist + be confirmed).

import { createClient } from "@supabase/supabase-js"
import { readFileSync } from "node:fs"

for (const line of (() => {
  try {
    return readFileSync(".env.local", "utf8").split("\n")
  } catch {
    return []
  }
})()) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const A = {
  email: process.env.RLS_USER_A,
  password: process.env.RLS_PASS_A,
}
const B = {
  email: process.env.RLS_USER_B,
  password: process.env.RLS_PASS_B,
}

if (!url || !anon) {
  console.error("Missing Supabase env vars.")
  process.exit(1)
}
if (!A.email || !A.password || !B.email || !B.password) {
  console.error("Set RLS_USER_A, RLS_PASS_A, RLS_USER_B and RLS_PASS_B.")
  process.exit(1)
}

let passed = 0
let failed = 0
function check(name, ok, detail = "") {
  if (ok) {
    passed++
    console.log(`  ✓ ${name}`)
  } else {
    failed++
    console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`)
  }
}

async function signIn(creds) {
  const client = createClient(url, anon, { auth: { persistSession: false } })
  const { data, error } = await client.auth.signInWithPassword(creds)
  if (error) throw new Error(`sign-in failed for ${creds.email}: ${error.message}`)
  return { client, userId: data.user.id }
}

const { client: clientA } = await signIn(A)
const { client: clientB, userId: userB } = await signIn(B)

// --- Collect user A's identifiers (as A, legitimately) ---
const { data: wsA } = await clientA
  .from("workspace_members")
  .select("workspace_id")
  .limit(1)
  .single()
const workspaceA = wsA.workspace_id
const { data: tradeA } = await clientA
  .from("trades")
  .select("id")
  .limit(1)
  .single()
const { data: importA } = await clientA
  .from("natural_language_imports")
  .select("id")
  .order("created_at", { ascending: false })
  .limit(1)
  .maybeSingle()

console.log(`\nUser A workspace: ${workspaceA}`)
console.log(`User B id: ${userB}\n`)

// --- Reads: every workspace table must return zero rows for B ---
const tables = [
  "trades",
  "daily_journals",
  "trading_accounts",
  "strategies",
  "trade_setups",
  "tags",
  "knowledge_entries",
  "knowledge_entry_versions",
  "knowledge_chunks",
  "ai_conversations",
  "ai_messages",
  "ai_analysis_runs",
  "natural_language_imports",
  "natural_language_import_records",
  "ai_provider_connections",
  "audit_events",
  "trade_attachments",
]
console.log("Reads (as B, filtering to A's workspace):")
for (const table of tables) {
  const { data, error } = await clientB
    .from(table)
    .select("*")
    .eq("workspace_id", workspaceA)
    .limit(5)
  check(`${table}`, !error && (data ?? []).length === 0, error?.message)
}

const { data: profileLeak } = await clientB
  .from("profiles")
  .select("*")
  .neq("id", userB)
check("profiles (other users)", (profileLeak ?? []).length === 0)

const { data: wsLeak } = await clientB
  .from("workspaces")
  .select("*")
  .eq("id", workspaceA)
check("workspaces (A's workspace row)", (wsLeak ?? []).length === 0)

const { data: tradeByIdLeak } = await clientB
  .from("trades")
  .select("*")
  .eq("id", tradeA.id)
check("trade by exact id", (tradeByIdLeak ?? []).length === 0)

// --- Writes: inserts/updates/deletes into A's workspace must fail ---
console.log("\nWrites (as B, against A's data):")
const { error: insertError } = await clientB.from("trades").insert({
  workspace_id: workspaceA,
  created_by: userB,
  trade_date: "2026-07-16",
  symbol: "US30",
  direction: "long",
  outcome: "manual_close",
  net_pnl: 1,
})
check("insert trade into A's workspace rejected", Boolean(insertError))

const { data: updateData } = await clientB
  .from("trades")
  .update({ net_pnl: 99999 })
  .eq("id", tradeA.id)
  .select()
check("update A's trade is a no-op", (updateData ?? []).length === 0)

const { data: deleteData } = await clientB
  .from("trades")
  .delete()
  .eq("id", tradeA.id)
  .select()
check("delete A's trade is a no-op", (deleteData ?? []).length === 0)

// Verify A's trade is intact after B's attempts.
const { data: intact } = await clientA
  .from("trades")
  .select("net_pnl")
  .eq("id", tradeA.id)
  .single()
check("A's trade unchanged", intact !== null && intact.net_pnl !== 99999)

// --- RPCs ---
console.log("\nRPCs (as B):")
if (importA) {
  const { error: rpcError } = await clientB.rpc("confirm_nl_import", {
    p_import_id: importA.id,
    p_records: [{ recordId: "00000000-0000-0000-0000-000000000000", trade: {} }],
  })
  check("confirm_nl_import on A's import rejected", Boolean(rpcError))
}
const { data: memberCheck } = await clientB.rpc("is_workspace_member", {
  ws: workspaceA,
})
check("is_workspace_member(A's ws) is false for B", memberCheck === false)

// --- Storage ---
console.log("\nStorage (as B):")
const { data: listData } = await clientB.storage
  .from("attachments")
  .list(workspaceA)
check("list A's attachment folder is empty", (listData ?? []).length === 0)

const { error: uploadError } = await clientB.storage
  .from("attachments")
  .upload(`${workspaceA}/rls-check.txt`, new Blob(["nope"]), {
    contentType: "text/plain",
  })
check("upload into A's folder rejected", Boolean(uploadError))

console.log(`\n${passed} passed, ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
