import type { Metadata } from "next";

import {
  DashboardStatRow,
  YearHeatmapMock,
} from "@/components/marketing/product-visuals";
import {
  DetailRow,
  FactGrid,
  PageCta,
  PageHero,
} from "@/components/marketing/page-kit";

export const metadata: Metadata = {
  title: "Analytics",
  description:
    "The metrics that actually move your P&L. Win rate, profit factor, expectancy, R-multiples, streaks, and rule adherence, computed deterministically from your own trades.",
};

export default function AnalyticsPage() {
  return (
    <>
      <PageHero
        eyebrow="Analytics dashboard"
        title={
          <>
            Find the leak,
            <br />
            not just the score
          </>
        }
        blurb="Win rate is where most journals stop. PnL Trak keeps going, tracking the metrics that explain why your P&L moves the way it does, all computed from the same engine so the numbers never disagree."
        visual={<DashboardStatRow />}
      />

      <DetailRow
        title="The stats that explain the score"
        body="A 40% win rate can be more profitable than 70%. Profit factor, expectancy, and average win versus loss tell you whether your winners are big enough and your losers small enough to matter."
        points={[
          "Net P&L, win rate, profit factor, and expectancy by period",
          "Average win, average loss, and current streak at a glance",
          "Switch between 7 day, 30 day, month-to-date, and all time",
        ]}
        visual={<DashboardStatRow />}
      />

      <DetailRow
        flip
        title="Risk-aware when you log it"
        body="Add the risk you took on a trade and PnL Trak reports it in R, so a good outcome on a reckless trade stops looking like skill. Track how often you followed your own rules while you are at it."
        points={[
          "Average R-multiple across trades with risk data",
          "Rule adherence rate for the trades you tracked",
          "See performance trend across a full year",
        ]}
        visual={<YearHeatmapMock />}
      />

      <FactGrid
        eyebrow="Numbers you can trust"
        title="Analytics that refuse to flatter you"
        facts={[
          {
            title: "One source of truth",
            body: "The dashboard, calendar, and AI analyst all call the same metric functions, so a stat is identical everywhere it appears.",
          },
          {
            title: "Clear inclusion rules",
            body: "Open and cancelled trades are excluded from performance; breakevens count toward totals but not win rate. The rules are documented, not hidden.",
          },
          {
            title: "Small-sample honesty",
            body: "Below a handful of trades, the dashboard flags the numbers as directional rather than conclusive.",
          },
          {
            title: "Profit factor and expectancy",
            body: "See gross profit against gross loss and your mean result per trade, the two numbers that decide long-term survival.",
          },
          {
            title: "Streaks that update live",
            body: "Your current run of wins or losses is tracked from the most recent trade backward, so you always know where you stand.",
          },
          {
            title: "Broker-style rounding",
            body: "Money rounds half-away-from-zero, the way brokers do, so your totals match your statements to the cent.",
          },
        ]}
      />

      <PageCta
        title="Put real numbers behind your trading"
        blurb="Log your trades and let the metrics tell you the truth. Free to start, no card required."
      />
    </>
  );
}
