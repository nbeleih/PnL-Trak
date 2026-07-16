"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { getUserContext } from "@/lib/auth/context"
import { createClient } from "@/lib/supabase/server"

export type JournalState = { error: string | null }

const journalSchema = z.object({
  journalDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  premarketPlan: z.string().max(10_000).optional(),
  dailyBias: z.string().max(500).optional(),
  marketConditions: z.string().max(2_000).optional(),
  dailyGoal: z.string().max(2_000).optional(),
  eodReview: z.string().max(10_000).optional(),
  lessonsLearned: z.string().max(10_000).optional(),
  emotionalState: z.string().max(500).optional(),
  followedRules: z.enum(["yes", "no", "unset"]).default("unset"),
  dailyRating: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().int().min(1).max(5).optional()
  ),
})

export async function saveDailyJournal(
  _prev: JournalState,
  formData: FormData
): Promise<JournalState> {
  const raw: Record<string, FormDataEntryValue | undefined> = {}
  for (const key of [
    "journalDate",
    "premarketPlan",
    "dailyBias",
    "marketConditions",
    "dailyGoal",
    "eodReview",
    "lessonsLearned",
    "emotionalState",
    "followedRules",
    "dailyRating",
  ]) {
    const value = formData.get(key)
    raw[key] = value === null ? undefined : value
  }

  const parsed = journalSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const ctx = await getUserContext()
  const supabase = await createClient()
  const v = parsed.data

  const clean = (s: string | undefined) => (s && s.trim() ? s.trim() : null)

  const { error } = await supabase.from("daily_journals").upsert(
    {
      workspace_id: ctx.workspace.id,
      created_by: ctx.userId,
      journal_date: v.journalDate,
      premarket_plan: clean(v.premarketPlan),
      daily_bias: clean(v.dailyBias),
      market_conditions: clean(v.marketConditions),
      daily_goal: clean(v.dailyGoal),
      eod_review: clean(v.eodReview),
      lessons_learned: clean(v.lessonsLearned),
      emotional_state: clean(v.emotionalState),
      followed_rules:
        v.followedRules === "unset" ? null : v.followedRules === "yes",
      daily_rating: v.dailyRating ?? null,
    },
    { onConflict: "workspace_id,journal_date" }
  )

  if (error) {
    return { error: "Could not save the journal. Please try again." }
  }

  revalidatePath("/app", "layout")
  redirect(`/app/day/${v.journalDate}`)
}
