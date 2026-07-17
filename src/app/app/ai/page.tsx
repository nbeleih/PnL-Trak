import Link from "next/link";
import { randomUUID } from "node:crypto";

import { requireOnboarded } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { resolveChatModel } from "@/lib/ai/providers";
import { AnalystChat } from "@/components/ai/analyst-chat";

export const metadata = { title: "AI Analyst" };

export default async function AiPage() {
  const ctx = await requireOnboarded();
  const supabase = await createClient();

  const [{ data: conversations }, resolved] = await Promise.all([
    supabase
      .from("ai_conversations")
      .select("id, title, updated_at")
      .eq("workspace_id", ctx.workspace.id)
      .order("updated_at", { ascending: false })
      .limit(5),
    resolveChatModel(ctx),
  ]);

  return (
    <div className="flex w-full flex-1 flex-col space-y-4 lg:mx-auto lg:max-w-3xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">AI Analyst</h1>
        <p className="text-sm text-muted-foreground">
          {resolved
            ? `Using ${resolved.modelId}${resolved.source === "env" ? " (app key)" : ""}`
            : "Grounded answers from your own journal"}
        </p>
      </div>

      {conversations && conversations.length > 0 ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {conversations.map((conversation) => (
            <Link
              key={conversation.id}
              href={`/app/ai/c/${conversation.id}`}
              className="max-w-48 shrink-0 truncate rounded-full border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent active:bg-accent"
            >
              {conversation.title}
            </Link>
          ))}
        </div>
      ) : null}

      <AnalystChat
        conversationId={randomUUID()}
        initialMessages={[]}
        hasProvider={Boolean(resolved)}
      />
    </div>
  );
}
