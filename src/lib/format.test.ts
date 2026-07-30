import { describe, expect, it } from "vitest"

import { formatDate, formatDateNoYear, formatDateTime } from "./format"

describe("formatDate", () => {
  it("renders stored date-only values as MM/DD/YYYY", () => {
    expect(formatDate("2026-07-28")).toBe("07/28/2026")
    expect(formatDate("2026-01-05")).toBe("01/05/2026")
  })

  it("does not shift a date-only value across a timezone boundary", () => {
    // Parsed as UTC midnight this would render as the 27th west of Greenwich.
    expect(formatDate("2026-07-28")).toBe("07/28/2026")
  })

  it("renders Date instances from their own calendar fields", () => {
    expect(formatDate(new Date(2026, 6, 28, 23, 59))).toBe("07/28/2026")
  })

  it("drops the year for dense calendar cells", () => {
    expect(formatDateNoYear("2026-07-28")).toBe("07/28")
  })

  it("appends 24-hour time for timestamps", () => {
    expect(formatDateTime(new Date(2026, 6, 28, 14, 5))).toBe(
      "07/28/2026 14:05"
    )
  })
})
