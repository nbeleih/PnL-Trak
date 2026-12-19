"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { signup, type AuthState } from "@/lib/auth/actions";
import { GoogleButton } from "@/components/auth/google-button";
import { Turnstile, TURNSTILE_ENABLED } from "@/components/auth/turnstile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthState = { error: null };

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signup, initialState);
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
          Create your account
        </h1>
        <p className="text-sm text-muted-foreground">
          Start your journal. Private to you by default.
        </p>
      </div>

      <GoogleButton />

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">
          or sign up with email
        </span>
        <span className="h-px flex-1 bg-border" />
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
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className="h-11"
          />
          <p className="text-xs text-muted-foreground">At least 8 characters.</p>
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
          {pending ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
