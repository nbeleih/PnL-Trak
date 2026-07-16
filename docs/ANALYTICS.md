# Analytics definitions

Single source of truth: `src/lib/analytics/metrics.ts` (unit tests in
`metrics.test.ts`). The dashboard, calendar, and future AI tools all call
these functions — no metric is ever recomputed ad hoc in UI code.

## Inclusion rules

| Trade state | In sample? | In win rate? | In P&L sums? |
| --- | --- | --- | --- |
| Win (`net_pnl > 0`) | ✅ | ✅ (numerator) | ✅ |
| Loss (`net_pnl < 0`) | ✅ | ✅ | ✅ |
| Breakeven (`net_pnl = 0`) | ✅ | ❌ | ✅ (adds 0) |
| `open` | ❌ | ❌ | ❌ (calendar shows an "open" marker) |
| `cancelled` | ❌ | ❌ | ❌ |
| Soft-deleted | ❌ (filtered in queries) | ❌ | ❌ |

## Formulas

- **Net P&L** = Σ `net_pnl` over closed trades.
- **Gross profit** = Σ `net_pnl` where `net_pnl > 0`.
- **Gross loss** = Σ `net_pnl` where `net_pnl < 0` (negative number).
- **Win rate** = wins / (wins + losses). Breakevens excluded. `null` with no
  decided trades.
- **Average winner** = gross profit / wins.
- **Average loser** = gross loss / losses (negative).
- **Profit factor** = gross profit / |gross loss|. `null` when there are no
  losses (displayed as "—", never ∞).
- **Expectancy** = net P&L / closed trades (includes breakevens).
- **Average R** = Σ `r_multiple` / count of trades with an R value; the count
  is reported alongside as `rSampleSize`.
- **R-multiple** (per trade) = `net_pnl / risk_amount`, only when
  `risk_amount > 0`.
- **Current streak** = consecutive same-sign results walking back from the
  most recent closed trade; breakevens are skipped, not streak-breaking.
  Positive = wins, negative = losses.
- **Rule adherence** = rules-followed trades / trades where
  `followed_rules` is not null; sample size reported.
- **Daily P&L** = Σ `net_pnl` of that day's closed trades. Days with only
  open trades show an "open" state instead of a total.

## Presentation rules

- Every metric that depends on a subset reports its sample size; the
  dashboard shows a small-sample warning under 10 closed trades.
- Rounding: money half-away-from-zero to 2 dp; ratios to 4 dp internally,
  displayed at 1–2 dp.
- Win/loss state is never communicated by color alone (labels + signs
  accompany all colored values).
