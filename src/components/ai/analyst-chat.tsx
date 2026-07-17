"use client";

import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { Loader2, Sparkles, Wrench } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RichText } from "@/components/ai/rich-text";

const SUGGESTIONS = [
  "What's my most profitable setup in the last 30 days?",
  "Am I better trading long or short?",
  "Which weekday loses me the most money?",
  "What mistakes show up in my losing trades?",
];

const TOOL_LABELS: Record<string, string> = {
  get_performance_summary: "Calculating performance",
  get_setup_performance: "Analyzing setups",
  get_performance_breakdown: "Breaking down results",
  compare_periods: "Comparing periods",
  search_trade_notes: "Searching trade notes",
  get_trade_details: "Reading trades",
  get_daily_journal_entries: "Reading daily journals",
  search_strategy_knowledge: "Checking your definitions",
  identify_common_mistakes: "Aggregating mistakes",
};

function friendlyError(raw: string | undefined): string {
  if (!raw) return "Something went wrong. Please try again.";
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed?.error === "string") return parsed.error;
  } catch {
    // not JSON — fall through
  }
  return raw;
}

type Props = {
  conversationId: string;
  initialMessages: UIMessage[];
  hasProvider: boolean;
};

export function AnalystChat({
  conversationId,
  initialMessages,
  hasProvider,
}: Props) {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error } = useChat({
    id: conversationId,
    messages: initialMessages,
    transport: new DefaultChatTransport({
      api: "/api/ai/chat",
      body: { conversationId },
    }),
  });

  const busy = status === "submitted" || status === "streaming";

  function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    sendMessage({ text: trimmed });
    setInput("");
  }

  return (
    <div className="flex flex-1 flex-col lg:max-w-3xl">
      {!hasProvider ? (
        <div className="mb-4 rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 text-sm">
          <p className="font-medium">No AI provider configured</p>
          <p className="mt-1 text-muted-foreground">
            Add an OpenAI or Anthropic API key to start asking questions about
            your journal.
          </p>
          <Button asChild size="sm" className="mt-3">
            <Link href="/app/settings/integrations">Set up AI</Link>
          </Button>
        </div>
      ) : null}

      <div className="flex-1 space-y-4 pb-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted">
              <Sparkles className="size-6" aria-hidden />
            </span>
            <div>
              <p className="font-medium">Ask about your trading</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                Answers are calculated from your journal and link to the
                supporting trades. Analysis of your past — not financial
                advice.
              </p>
            </div>
            {hasProvider ? (
              <div className="flex w-full max-w-md flex-col gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => submit(suggestion)}
                    className="rounded-xl border p-3 text-left text-sm transition-colors hover:bg-accent active:bg-accent"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={
                message.role === "user"
                  ? "ml-8 rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground"
                  : "mr-2 text-sm"
              }
            >
              {message.parts.map((part, index) => {
                if (part.type === "text") {
                  return message.role === "user" ? (
                    <p key={index} className="whitespace-pre-wrap">
                      {part.text}
                    </p>
                  ) : (
                    <RichText key={index} text={part.text} />
                  );
                }
                if (part.type.startsWith("tool-")) {
                  const toolName = part.type.slice(5);
                  return (
                    <span
                      key={index}
                      className="my-1 mr-1 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground"
                    >
                      <Wrench className="size-3" aria-hidden />
                      {TOOL_LABELS[toolName] ?? toolName}
                    </span>
                  );
                }
                return null;
              })}
            </div>
          ))
        )}

        {status === "submitted" ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Analyzing your journal…
          </p>
        ) : null}

        {error ? (
          <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {friendlyError(error.message)}
          </p>
        ) : null}
      </div>

      <form
        className="sticky bottom-20 flex items-end gap-2 bg-background/95 py-2 lg:bottom-0 lg:py-3"
        onSubmit={(event) => {
          event.preventDefault();
          submit(input);
        }}
      >
        <Textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit(input);
            }
          }}
          rows={1}
          maxLength={4000}
          placeholder="Ask about your trades…"
          aria-label="Message the AI analyst"
          className="min-h-11 flex-1 resize-none"
          disabled={!hasProvider}
        />
        <Button type="submit" size="lg" disabled={busy || !hasProvider}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : "Send"}
        </Button>
      </form>
    </div>
  );
}
