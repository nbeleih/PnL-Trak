"use client";

import Link from "next/link";
import { useActionState } from "react";

import { saveDailyJournal, type JournalState } from "@/lib/journal/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const initialState: JournalState = { error: null };

type Props = {
  date: string;
  defaults: {
    premarketPlan: string;
    dailyBias: string;
    marketConditions: string;
    dailyGoal: string;
    eodReview: string;
    lessonsLearned: string;
    emotionalState: string;
    followedRules: string;
    dailyRating: string;
  };
};

export function JournalForm({ date, defaults }: Props) {
  const [state, formAction, pending] = useActionState(
    saveDailyJournal,
    initialState
  );

  return (
    <form action={formAction} className="space-y-5 lg:max-w-2xl">
      <input type="hidden" name="journalDate" value={date} />

      <div className="space-y-2">
        <Label htmlFor="premarketPlan">Pre-market plan</Label>
        <Textarea
          id="premarketPlan"
          name="premarketPlan"
          rows={3}
          defaultValue={defaults.premarketPlan}
          placeholder="Key levels, news, scenarios…"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="dailyBias">Bias</Label>
          <Input
            id="dailyBias"
            name="dailyBias"
            defaultValue={defaults.dailyBias}
            placeholder="Long / short / neutral"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="emotionalState">Emotional state</Label>
          <Input
            id="emotionalState"
            name="emotionalState"
            defaultValue={defaults.emotionalState}
            placeholder="rested, distracted…"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="marketConditions">Market conditions</Label>
        <Textarea
          id="marketConditions"
          name="marketConditions"
          rows={2}
          defaultValue={defaults.marketConditions}
          placeholder="Trending, choppy, news-driven…"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="dailyGoal">Goal for the day</Label>
        <Input
          id="dailyGoal"
          name="dailyGoal"
          defaultValue={defaults.dailyGoal}
          placeholder="e.g. Only A+ setups, max 3 trades"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="eodReview">End-of-day review</Label>
        <Textarea
          id="eodReview"
          name="eodReview"
          rows={3}
          defaultValue={defaults.eodReview}
          placeholder="What happened? What did you do well or poorly?"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="lessonsLearned">Lessons learned</Label>
        <Textarea
          id="lessonsLearned"
          name="lessonsLearned"
          rows={2}
          defaultValue={defaults.lessonsLearned}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="followedRules">Followed rules?</Label>
          <Select
            name="followedRules"
            items={{ unset: "Not tracked", yes: "Yes", no: "No" }}
            defaultValue={defaults.followedRules}
          >
            <SelectTrigger id="followedRules" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="unset">Not tracked</SelectItem>
              <SelectItem value="yes">Yes</SelectItem>
              <SelectItem value="no">No</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="dailyRating">Day rating (1–5)</Label>
          <Input
            id="dailyRating"
            name="dailyRating"
            type="number"
            min={1}
            max={5}
            defaultValue={defaults.dailyRating}
          />
        </div>
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <div className="sticky bottom-20 flex gap-3 bg-background/95 py-2 lg:bottom-0 lg:py-3">
        <Button type="submit" size="lg" className="flex-1" disabled={pending}>
          {pending ? "Saving…" : "Save journal"}
        </Button>
        <Button type="button" size="lg" variant="outline" asChild>
          <Link href={`/app/day/${date}`}>Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
