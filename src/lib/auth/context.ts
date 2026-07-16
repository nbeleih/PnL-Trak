import { cache } from "react"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import type { Tables } from "@/lib/database.types"

export type UserContext = {
  userId: string
  email: string | null
  profile: Tables<"profiles">
  preferences: Tables<"user_preferences">
  workspace: Tables<"workspaces">
}

/**
 * Loads the authenticated user's profile, preferences, and workspace,
 * or null when unauthenticated/unprovisioned. Route handlers use this
 * directly so they can return 401 instead of redirecting.
 */
export const loadUserContext = cache(async (): Promise<UserContext | null> => {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const [profileRes, prefsRes, membershipRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("user_preferences").select("*").eq("user_id", user.id).single(),
    supabase
      .from("workspace_members")
      .select("workspace_id, workspaces(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .single(),
  ])

  const workspace = membershipRes.data?.workspaces as Tables<"workspaces"> | null

  if (!profileRes.data || !prefsRes.data || !workspace) return null

  return {
    userId: user.id,
    email: user.email ?? null,
    profile: profileRes.data,
    preferences: prefsRes.data,
    workspace,
  }
})

/**
 * Page/server-action variant: redirects to /login when unauthenticated.
 * The workspace id used for queries is always derived server-side from
 * the session, never from client input.
 */
export async function getUserContext(): Promise<UserContext> {
  const ctx = await loadUserContext()
  if (!ctx) redirect("/login")
  return ctx
}

/** Like getUserContext, but also requires completed onboarding. */
export async function requireOnboarded(): Promise<UserContext> {
  const ctx = await getUserContext()
  if (!ctx.profile.onboarded_at) redirect("/onboarding")
  return ctx
}
