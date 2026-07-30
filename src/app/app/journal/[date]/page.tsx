import { notFound } from "next/navigation";
import { format, parseISO } from "date-fns";

import { requireOnboarded } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { JournalForm } from "./journal-form";

export const metadata = { title: "Daily journal" };

export default async function JournalPage({
  params,
}: {
  params: Promise<{ date: string }>;
}) {
  const { date } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) notFound();

  const ctx = await requireOnboarded();
  const supabase = await createClient();
  const { data: journal } = await supabase
    .from("daily_journals")
    .select("*")
    .eq("workspace_id", ctx.workspace.id)
    .eq("journal_date", date)
    .maybeSingle();

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Daily journal</h1>
        <p className="text-sm text-muted-foreground">
          {`${format(parseISO(date), "EEEE")}, ${formatDate(date)}`}
        </p>
      </div>
      <JournalForm
        date={date}
        defaults={{
          premarketPlan: journal?.premarket_plan ?? "",
          dailyBias: journal?.daily_bias ?? "",
          marketConditions: journal?.market_conditions ?? "",
          dailyGoal: journal?.daily_goal ?? "",
          eodReview: journal?.eod_review ?? "",
          lessonsLearned: journal?.lessons_learned ?? "",
          emotionalState: journal?.emotional_state ?? "",
          followedRules:
            journal?.followed_rules === null || journal === null
              ? "unset"
              : journal.followed_rules
                ? "yes"
                : "no",
          dailyRating: journal?.daily_rating
            ? String(journal.daily_rating)
            : "",
        }}
      />
    </div>
  );
}
