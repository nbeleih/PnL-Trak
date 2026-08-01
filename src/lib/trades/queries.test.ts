import { describe, expect, it } from "vitest"

import {
  UNASSIGNED_ACCOUNT,
  accountParam,
  defaultAccountId,
  resolveAccountScope,
} from "@/lib/trades/accounts"

const ACCOUNTS = [
  { id: "11111111-1111-4111-8111-111111111111" },
  { id: "22222222-2222-4222-8222-222222222222" },
]

const ALL = { kind: "all" } as const
const UNASSIGNED = { kind: "unassigned" } as const

describe("resolveAccountScope", () => {
  it("returns the id when the account belongs to the caller", () => {
    expect(resolveAccountScope(ACCOUNTS[1].id, ACCOUNTS)).toEqual({
      kind: "account",
      id: ACCOUNTS[1].id,
    })
  })

  it("treats a missing param as all accounts", () => {
    expect(resolveAccountScope(undefined, ACCOUNTS)).toEqual(ALL)
  })

  it("treats the 'all' sentinel as all accounts", () => {
    expect(resolveAccountScope("all", ACCOUNTS)).toEqual(ALL)
  })

  it("falls back to all accounts for an id the caller doesn't own", () => {
    // A stale bookmark, or another workspace's account id.
    const foreign = "33333333-3333-4333-8333-333333333333"
    expect(resolveAccountScope(foreign, ACCOUNTS)).toEqual(ALL)
  })

  it("falls back to all accounts for a malformed id", () => {
    // Guards the query: a non-UUID reaching .eq('account_id') errors Postgres.
    // The union is what keeps that unreachable — an unrecognised param can only
    // become { kind: "all" }, never { kind: "account" }.
    expect(resolveAccountScope("'; drop table trades;--", ACCOUNTS)).toEqual(ALL)
    expect(resolveAccountScope("abc", ACCOUNTS)).toEqual(ALL)
  })

  it("falls back to all accounts when none exist", () => {
    expect(resolveAccountScope(ACCOUNTS[0].id, [])).toEqual(ALL)
  })

  it("ignores an empty string", () => {
    expect(resolveAccountScope("", ACCOUNTS)).toEqual(ALL)
  })

  it("recognises the unassigned sentinel", () => {
    expect(resolveAccountScope(UNASSIGNED_ACCOUNT, ACCOUNTS)).toEqual(UNASSIGNED)
  })

  it("recognises unassigned even with no accounts", () => {
    // Trades can outlive the account list, so this must not need a match.
    expect(resolveAccountScope(UNASSIGNED_ACCOUNT, [])).toEqual(UNASSIGNED)
  })
})

describe("accountParam", () => {
  it("round-trips every param the filter can write", () => {
    for (const param of [undefined, "all", ACCOUNTS[0].id, UNASSIGNED_ACCOUNT]) {
      const expected = param === "all" ? undefined : param
      expect(accountParam(resolveAccountScope(param, ACCOUNTS))).toBe(expected)
    }
  })

  it("omits the param for all accounts", () => {
    expect(accountParam(ALL)).toBeUndefined()
  })
})

describe("defaultAccountId", () => {
  it("prefers the flagged default over list order", () => {
    expect(
      defaultAccountId([
        { id: "a", is_default: false },
        { id: "b", is_default: true },
      ])
    ).toBe("b")
  })

  it("falls back to the first account when nothing is flagged", () => {
    // createAccount never sets is_default, so a workspace whose accounts were
    // all added from /app/accounts still needs an answer here.
    expect(defaultAccountId([{ id: "a" }, { id: "b" }])).toBe("a")
  })

  it("returns undefined when there are no accounts", () => {
    expect(defaultAccountId([])).toBeUndefined()
  })
})
