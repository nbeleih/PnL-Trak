"use server"

import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { z } from "zod"

import { createClient } from "@/lib/supabase/server"

const credentialsSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
})

const emailSchema = z.object({
  email: z.email("Enter a valid email address"),
})

export type AuthState = { error: string | null; message?: string | null }

async function siteUrl() {
  const h = await headers()
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000"
  const proto = h.get("x-forwarded-proto") ?? "http"
  return `${proto}://${host}`
}

export async function login(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const captchaToken = formData.get("captchaToken")
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    ...parsed.data,
    options:
      typeof captchaToken === "string" && captchaToken
        ? { captchaToken }
        : undefined,
  })
  if (error) {
    return { error: "Invalid email or password." }
  }

  const next = formData.get("next")
  redirect(
    typeof next === "string" && next.startsWith("/app") ? next : "/app/dashboard"
  )
}

export async function signup(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const captchaToken = formData.get("captchaToken")
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    options: {
      emailRedirectTo: `${await siteUrl()}/auth/confirm`,
      ...(typeof captchaToken === "string" && captchaToken
        ? { captchaToken }
        : {}),
    },
  })
  if (error) {
    return { error: error.message }
  }

  // When email confirmation is enabled there is no session yet.
  if (!data.session) {
    return {
      error: null,
      message: "Check your inbox to confirm your email, then sign in.",
    }
  }

  redirect("/onboarding")
}

export async function forgotPassword(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = emailSchema.safeParse({ email: formData.get("email") })
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const captchaToken = formData.get("captchaToken")
  const supabase = await createClient()
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await siteUrl()}/auth/confirm?next=/reset-password`,
    ...(typeof captchaToken === "string" && captchaToken
      ? { captchaToken }
      : {}),
  })

  // Always report success so the form cannot be used to probe accounts.
  return {
    error: null,
    message: "If an account exists for that email, a reset link is on its way.",
  }
}

export async function resetPassword(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = z
    .object({ password: z.string().min(8, "Password must be at least 8 characters") })
    .safeParse({ password: formData.get("password") })
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  })
  if (error) {
    return { error: error.message }
  }

  redirect("/app/dashboard")
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}
