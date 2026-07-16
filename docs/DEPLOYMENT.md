# Deployment checklist

## 1. Environment

Set on the host (Vercel → Project → Environment Variables):

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Publishable key (RLS enforces access) |
| `APP_ENCRYPTION_KEY` | ✅ | `openssl rand -base64 32`. Rotating it invalidates stored AI keys — users just re-enter them |
| `OPENAI_API_KEY` | optional | App-managed fallback + knowledge embeddings |
| `ANTHROPIC_API_KEY` | optional | App-managed fallback |

## 2. Supabase

- [ ] All migrations in `supabase/migrations/` applied (0001–0014).
- [ ] **Auth → URL configuration**: set Site URL to the production domain and
      add `https://<domain>/auth/confirm` to redirect URLs (email
      confirmation + password reset links break without this).
- [ ] **Auth → SMTP**: configure custom SMTP before inviting users — the
      built-in mailer is heavily rate-limited.
- [ ] **Auth → Passwords**: enable leaked-password protection (paid plans).
- [ ] Consider Point-in-Time Recovery / scheduled backups for the database.
- [ ] Run the advisors (Dashboard → Advisors) after any schema change.

## 3. Pre-flight checks (run locally against production Supabase)

```bash
npm test                       # 48 unit tests
npm run test:rls               # RLS isolation: user B vs user A (28 checks)
npx playwright install chromium && npm run test:e2e   # core E2E flows
npm run build                  # production build + typecheck
```

`test:rls` needs two confirmed users; pass them via
`RLS_USER_A/RLS_PASS_A/RLS_USER_B/RLS_PASS_B` env vars.

## 4. App host (Vercel or any Node host)

- [ ] Framework preset **Next.js**, `npm run build`.
- [ ] The AI chat rate limiter is per-instance in-memory. Fine for one
      region/instance; move to a durable store (e.g. Upstash) when scaling out.
- [ ] Wire an error monitor: `src/app/error.tsx` /
      `global-error.tsx` mark the hook points (e.g. `Sentry.captureException`).

## 5. Post-deploy smoke test

1. Sign up with a real email → confirmation email arrives → confirm → onboard.
2. Add a trade; check dashboard + calendar.
3. Settings → AI integrations → add a key (verifies against the provider).
4. Ask the AI analyst a question; confirm cited trade links open.
5. AI bulk entry: paste two trades → review → confirm → both appear.
6. More → Export my data downloads JSON.

## Known intentional advisor warnings

- `is_workspace_member` / `is_workspace_editor` / `log_audit_event` /
  `delete_own_account` are SECURITY DEFINER and callable by `authenticated` —
  by design. The first two only answer membership for the caller; the audit
  logger writes rows the caller could read anyway; account deletion operates
  strictly on `auth.uid()`.
- "Unused index" INFO entries are expected until real traffic exercises the
  FTS and vector indexes.
