import { describe, expect, it } from "vitest"

import { resolveAccountId } from "@/lib/trades/queries"

const ACCOUNTS = [
  { id: "11111111-1111-4111-8111-111111111111" },
  { id: "22222222-2222-4222-8222-222222222222" },
]

describe("resolveAccountId", () => {
  it("returns the id when the account belongs to the caller", () => {
    expect(resolveAccountId(ACCOUNTS[1].id, ACCOUNTS)).toBe(ACCOUNTS[1].id)
  })

  it("treats a missing param as all accounts", () => {
    expect(resolveAccountId(undefined, ACCOUNTS)).toBeUndefined()
  })

  it("treats the 'all' sentinel as all accounts", () => {
    expect(resolveAccountId("all", ACCOUNTS)).toBeUndefined()
  })

  it("falls back to all accounts for an id the caller doesn't own", () => {
    // A stale bookmark, or another workspace's account id.
    const foreign = "33333333-3333-4333-8333-333333333333"
    expect(resolveAccountId(foreign, ACCOUNTS)).toBeUndefined()
  })

  it("falls back to all accounts for a malformed id", () => {
    // Guards the query: a non-UUID reaching .eq('account_id') errors Postgres.
    expect(resolveAccountId("'; drop table trades;--", ACCOUNTS)).toBeUndefined()
    expect(resolveAccountId("abc", ACCOUNTS)).toBeUndefined()
  })

  it("falls back to all accounts when none exist", () => {
    expect(resolveAccountId(ACCOUNTS[0].id, [])).toBeUndefined()
  })

  it("ignores an empty string", () => {
    expect(resolveAccountId("", ACCOUNTS)).toBeUndefined()
  })
})
