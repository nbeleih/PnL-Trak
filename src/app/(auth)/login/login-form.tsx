"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";

import { login, type AuthState } from "@/lib/auth/actions";
import { GoogleButton } from "@/components/auth/google-button";
import { Turnstile, TURNSTILE_ENABLED } from "@/components/auth/turnstile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";

const initialState: AuthState = { error: null };

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? undefined;
  const oauthFailed = searchParams.get("error") === "oauth";
  const [state, formAction, pending] = useActionState(login, initialState);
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
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to your trading journal.
        </p>
      </div>

      {oauthFailed ? (
        <p role="alert" className="text-sm text-destructive">
          Google sign-in didn&apos;t complete. Please try again.
        </p>
      ) : null}

      <GoogleButton next={next} />

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">
          or continue with email
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="next" value={next ?? ""} />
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
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            required
            className="h-11"
          />
        </div>
        {TURNSTILE_ENABLED ? (
          <Turnstile key={captchaKey} onVerify={setCaptchaToken} />
        ) : null}
        <input type="hidden" name="captchaToken" value={captchaToken} />
        {state.error ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        ) : null}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={pending || (TURNSTILE_ENABLED && !captchaToken)}
        >
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        New to PnL Trak?{" "}
        <Link
          href="/signup"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
