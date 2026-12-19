import { redirect } from "next/navigation"
import { type NextRequest } from "next/server"
import { type EmailOtpType } from "@supabase/supabase-js"

import { createClient } from "@/lib/supabase/server"

/**
 * Handles email confirmation and password-recovery links.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token_hash = searchParams.get("token_hash")
  const type = searchParams.get("type") as EmailOtpType | null
  // User-controllable, so only known in-app destinations are honoured. A bare
  // "starts with /" check would let `//evil.com` through as an open redirect.
  const nextParam = searchParams.get("next")
  const next =
    nextParam === "/reset-password" || nextParam?.startsWith("/app/")
      ? nextParam
      : "/app/dashboard"

  if (token_hash && type) {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({ type, token_hash })
    if (!error) {
      redirect(next)
    }
  }

  redirect("/login?error=confirmation")
}
