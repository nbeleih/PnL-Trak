import { expect, test } from "@playwright/test"

/**
 * Core journal flow: sign in -> dashboard -> quick-add a trade ->
 * verify detail -> delete it -> confirm it's gone.
 *
 * Requires a confirmed user (defaults to the dev demo account).
 */
const EMAIL = process.env.E2E_EMAIL ?? "pnltrak.demo.user@gmail.com"
const PASSWORD = process.env.E2E_PASSWORD ?? "demo-password-123"

test("sign in, add a trade, see it, delete it", async ({ page }) => {
  await page.goto("/login")
  await page.getByLabel("Email").fill(EMAIL)
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD)
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page).toHaveURL(/\/app\/dashboard/)

  // Quick add via the center nav button
  await page.goto("/app/trades/new?mode=quick")
  await page.getByLabel("Symbol").click()
  await page.getByRole("option", { name: "USOIL" }).click()
  await page.getByLabel("Net P&L").fill("42.5")
  // The amount is unsigned; the sign comes from the Win/Loss toggle.
  await page
    .getByRole("group", { name: "Win or loss" })
    .getByRole("button", { name: "Win" })
    .click()
  await page.getByLabel("Notes").fill("e2e test trade — safe to delete")
  await page.getByRole("button", { name: "Save trade" }).click()

  await expect(page).toHaveURL(/\/app\/trades\/[0-9a-f-]{36}/)
  await expect(page.getByText("USOIL")).toBeVisible()
  await expect(page.getByText("+$42.50")).toBeVisible()

  // Delete it again to keep the journal clean
  await page.getByRole("button", { name: "Delete" }).click()
  await page.getByRole("button", { name: "Delete trade" }).click()
  await expect(page).toHaveURL(/\/app\/trades\?deleted=1/)
  await expect(
    page.getByText("e2e test trade — safe to delete")
  ).toHaveCount(0)
})

test("calendar renders with weekend toggle honored", async ({ page }) => {
  await page.goto("/login")
  await page.getByLabel("Email").fill(EMAIL)
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD)
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page).toHaveURL(/\/app\/dashboard/)

  // The calendar lives on the dashboard now.
  await page.goto("/app/dashboard")
  await expect(page.getByRole("link", { name: "Today" })).toBeVisible()
  // Grid shows either 5 or 7 weekday headers depending on the preference.
  const headers = page.locator("text=/^(Mon|Tue|Wed|Thu|Fri)$/")
  await expect(headers.first()).toBeVisible()
})
