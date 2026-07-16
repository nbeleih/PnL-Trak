"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { KnowledgeActionState } from "@/lib/knowledge/actions";
import {
  knowledgeEntryTypeLabels,
  knowledgeEntryTypeValues,
} from "@/lib/knowledge/schema";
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

const initialState: KnowledgeActionState = { error: null };

export type EntryFormDefaults = {
  entryType: string;
  title: string;
  body: string;
  exampleUsage: string;
  tags: string;
};

type Props = {
  action: (
    prev: KnowledgeActionState,
    formData: FormData
  ) => Promise<KnowledgeActionState>;
  defaults: EntryFormDefaults;
  submitLabel: string;
  cancelHref: string;
};

export function EntryForm({ action, defaults, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-5 lg:max-w-2xl">
      <div className="space-y-2">
        <Label htmlFor="entryType">Type</Label>
        <Select
          name="entryType"
          items={knowledgeEntryTypeLabels}
          defaultValue={defaults.entryType || "setup_definition"}
        >
          <SelectTrigger id="entryType" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {knowledgeEntryTypeValues.map((t) => (
              <SelectItem key={t} value={t}>
                {knowledgeEntryTypeLabels[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          name="title"
          required
          maxLength={200}
          placeholder="e.g. FVG, A+ Long, Max 3 trades per day"
          defaultValue={defaults.title}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="body">Explanation</Label>
        <Textarea
          id="body"
          name="body"
          required
          rows={8}
          maxLength={20000}
          placeholder="Write it the way you'd explain it to a trading buddy. The AI uses this verbatim when reading your notes."
          defaultValue={defaults.body}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="exampleUsage">Example usage (optional)</Label>
        <Textarea
          id="exampleUsage"
          name="exampleUsage"
          rows={2}
          maxLength={5000}
          placeholder='e.g. "Price filled the FVG then continued higher."'
          defaultValue={defaults.exampleUsage}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="tags">Tags (comma-separated, optional)</Label>
        <Input
          id="tags"
          name="tags"
          maxLength={500}
          placeholder="ict, longs, discipline"
          defaultValue={defaults.tags}
        />
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <div className="sticky bottom-20 flex gap-3 bg-background/95 py-2 lg:bottom-0 lg:py-3">
        <Button type="submit" size="lg" className="flex-1" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
        <Button type="button" size="lg" variant="outline" asChild>
          <Link href={cancelHref}>Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
