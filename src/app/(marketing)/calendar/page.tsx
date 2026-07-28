import type { Metadata } from "next";

import {
  CalendarMock,
  WeekViewMock,
  YearHeatmapMock,
} from "@/components/marketing/product-visuals";
import {
  DetailRow,
  FactGrid,
  PageCta,
  PageHero,
} from "@/components/marketing/page-kit";

export const metadata: Metadata = {
  title: "P&L Calendar",
  description:
    "See your trading on a calendar. Week, month, and year views with green and red day heatmaps, period totals, and every trade one tap away.",
};

export default function CalendarPage() {
  return (
    <>
      <PageHero
        eyebrow="P&L Calendar"
        title={
          <>
            Your track record,
            <br />
            colored in
          </>
        }
        blurb="Every trading day becomes a green or red cell. Zoom from a single week to a whole year and read the shape of your performance at a glance, no spreadsheet required."
        visual={<CalendarMock />}
      />

      <DetailRow
        title="Three views, one story"
        body="The same trades, framed for the question you are asking. Drill into a single week when you are reviewing a session, or pull back to a month or year to see the trend."
        points={[
          "Week view lists each day with its net P&L and trade count",
          "Month view is a full heatmap grid, colored by result",
          "Year view rolls up all twelve months into one screen",
        ]}
        visual={<WeekViewMock />}
      />

      <DetailRow
        flip
        title="A year on a single screen"
        body="Consistency is a pattern you can only see from a distance. The year view turns twelve months of trading into one grid, so a good streak or a rough patch is impossible to miss."
        points={[
          "Per-month totals with profit and loss coloring",
          "Spot seasonal strengths and the months to watch",
          "Jump straight from any month back into its days",
        ]}
        visual={<YearHeatmapMock />}
      />

      <FactGrid
        eyebrow="Built for how you actually review"
        title="Details that keep the calendar honest"
        facts={[
          {
            title: "Period totals everywhere",
            body: "Each view sums the net P&L and trade count for exactly the range you are looking at, so the header always matches the cells.",
          },
          {
            title: "Timezone correct",
            body: "Trade dates respect your configured timezone, so a late-night session lands on the day you actually traded it.",
          },
          {
            title: "Weekend toggle",
            body: "Hide Saturday and Sunday to keep a tight five-day grid, or show them when you trade crypto and futures around the clock.",
          },
          {
            title: "Open trades stay visible",
            body: "Days with positions still open are marked distinctly, so an incomplete day never masquerades as a flat one.",
          },
          {
            title: "One tap to the detail",
            body: "Every cell links to that day's trades and journal notes, so the number always has its story attached.",
          },
          {
            title: "Configurable week start",
            body: "Start your week on Monday, Sunday, or Saturday to match your market and your own habit.",
          },
        ]}
      />

      <PageCta
        title="See your next month take shape"
        blurb="Log your trades and watch the calendar fill in. Free to start, no card required."
      />
    </>
  );
}
