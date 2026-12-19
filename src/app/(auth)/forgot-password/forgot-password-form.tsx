"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { forgotPassword, type AuthState } from "@/lib/auth/actions";
import { Turnstile, TURNSTILE_ENABLED } from "@/components/auth/turnstile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthState = { error: null };

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    forgotPassword,
    initialState
  );
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const [handledState, setHandledState] = useState(state);

  // Turnstile tokens are single-use; get a fresh one after a failed submit.
  if (state !== handledState) {
    setHandledState(state);
    if (state.error) {
      setCaptchaToken("");
      setCaptchaKey((k) => k + 1);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">
          Reset your password
        </h1>
        <p className="text-sm text-muted-foreground">
          We&apos;ll email you a link to set a new one.
        </p>
      </div>

      <form action={formAction} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            className="h-11"
          />
        </div>
        {state.error ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        ) : null}
        {state.message ? (
          <p
            role="status"
            className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
          >
            {state.message}
          </p>
        ) : null}
        {TURNSTILE_ENABLED ? (
          <Turnstile key={captchaKey} onVerify={setCaptchaToken} />
        ) : null}
        <input type="hidden" name="captchaToken" value={captchaToken} />
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={pending || (TURNSTILE_ENABLED && !captchaToken)}
        >
          {pending ? "Sending…" : "Send reset link"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        <Link
          href="/login"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
