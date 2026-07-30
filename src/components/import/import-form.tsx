"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { Keyboard, Mic } from "lucide-react";
import { toast } from "sonner";

import { parseImport, type ImportActionState } from "@/lib/import/actions";
import { MAX_SOURCE_TEXT, mergeTranscript } from "@/lib/import/transcript";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { VoiceRecorder } from "@/components/import/voice-recorder";
import { cn } from "@/lib/utils";

const initialState: ImportActionState = { error: null };

const EXAMPLE = `I took four trades last week. On July 6 I took a NAS100 long and profited $120 — clean sweep of the lows. On Tuesday I hit my stop on gold and lost $70, chased it. On July 10 I hit take profit on US30 for +$150 after the reclaim. Friday breakeven on oil.`;

type Mode = "type" | "speak";

export function ImportForm({
  defaultText,
  voiceAvailable = false,
}: {
  defaultText?: string;
  voiceAvailable?: boolean;
}) {
  // Resubmitting the same attempt lands on the same import rather than
  // parsing twice. But a failed attempt has already spent its key on a
  // `failed` import row, so reusing it would bounce the retry to that row
  // and silently discard whatever the user just changed — which with voice
  // means losing a whole re-dictation. Rotate on the way into a retry, where
  // the previous result is right there to check.
  const idempotencyKey = useRef(crypto.randomUUID());
  const [state, formAction, pending] = useActionState(
    async (previous: ImportActionState, formData: FormData) => {
      if (previous.error) idempotencyKey.current = crypto.randomUUID();
      formData.set("idempotencyKey", idempotencyKey.current);
      return parseImport(previous, formData);
    },
    initialState
  );
  const [mode, setMode] = useState<Mode>("type");
  // Controlled rather than defaultValue: a transcript is written
  // programmatically, and React resets a form's uncontrolled fields to their
  // defaultValue once the action settles — which would silently discard a
  // dictation. Controlled also lets the 8000-character cap be enforced at
  // write time rather than only server-side.
  const [text, setText] = useState(defaultText ?? "");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleTranscript(transcript: string) {
    // Append: a second recording is nearly always an afterthought the user
    // wants added, not a replacement for what they already said.
    const { text: next, truncated } = mergeTranscript(text, transcript);
    setText(next);
    if (truncated) {
      toast.warning(
        "Trimmed to 8000 characters — the end of that recording was cut off."
      );
    }
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  const speaking = mode === "speak";

  return (
    <form action={formAction} className="space-y-4 lg:max-w-3xl">
      <div
        role="group"
        aria-label="Entry method"
        className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
      >
        {(["type", "speak"] as const).map((option) => {
          const active = mode === option;
          return (
            <button
              key={option}
              // Buttons default to submit inside a form — without this,
              // switching modes would fire the action.
              type="button"
              onClick={() => setMode(option)}
              aria-pressed={active}
              className={cn(
                "flex h-10 items-center justify-center gap-1.5 rounded-md text-sm font-medium transition-colors",
                active
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {option === "type" ? (
                <Keyboard className="size-4" />
              ) : (
                <Mic className="size-4" />
              )}
              {option === "type" ? "Type" : "Speak"}
            </button>
          );
        })}
      </div>

      {/* Speak stays selectable without a key so the feature is discoverable —
          picking it explains what's missing instead of doing nothing. */}
      {speaking && !voiceAvailable ? (
        <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 text-sm">
          <p className="font-medium">Voice entry needs an OpenAI key</p>
          <p className="mt-1 text-muted-foreground">
            Speech-to-text runs on OpenAI — Anthropic doesn&apos;t offer it. Add
            an OpenAI key to dictate your trades. Typing works either way.
          </p>
          <Button asChild size="sm" variant="outline" className="mt-3">
            <Link href="/app/settings/integrations">Add OpenAI key</Link>
          </Button>
        </div>
      ) : null}

      {speaking && voiceAvailable ? (
        <VoiceRecorder onTranscript={handleTranscript} disabled={pending} />
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="sourceText">
          {speaking ? "Transcript — edit before extracting" : "Describe your trades"}
        </Label>
        <Textarea
          id="sourceText"
          name="sourceText"
          ref={textareaRef}
          required
          rows={speaking ? 5 : 7}
          minLength={10}
          maxLength={MAX_SOURCE_TEXT}
          placeholder={
            speaking ? "Your words will appear here." : EXAMPLE
          }
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="text-sm"
        />
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            One or many trades, any wording — dates like “last Tuesday” are
            resolved in your timezone. Nothing is saved until you review and
            confirm.
          </p>
          {text.length > 6000 ? (
            <p
              className={cn(
                "shrink-0 font-mono text-xs tabular-nums",
                text.length >= MAX_SOURCE_TEXT
                  ? "text-destructive"
                  : "text-muted-foreground"
              )}
            >
              {text.length} / {MAX_SOURCE_TEXT}
            </p>
          ) : null}
        </div>
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Extracting trades…" : "Extract trades"}
      </Button>
    </form>
  );
}
