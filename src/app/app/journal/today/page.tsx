import { redirect } from "next/navigation";
import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";

import { requireOnboarded } from "@/lib/auth/context";

export default async function TodayJournalPage() {
  const ctx = await requireOnboarded();
  const today = format(TZDate.tz(ctx.preferences.timezone), "yyyy-MM-dd");
  redirect(`/app/journal/${today}`);
}
