import Link from "next/link";
import { notFound } from "next/navigation";
import type { UIMessage } from "ai";

import { requireOnboarded } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { resolveChatModel } from "@/lib/ai/providers";
import { Button } from "@/components/ui/button";
import { AnalystChat } from "@/components/ai/analyst-chat";

export const metadata = { title: "AI Analyst" };

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(conversationId)) notFound();

  const ctx = await requireOnboarded();
  const supabase = await createClient();

  const [{ data: conversation }, { data: rows }, resolved] = await Promise.all([
    supabase
      .from("ai_conversations")
      .select("id, title")
      .eq("id", conversationId)
      .eq("workspace_id", ctx.workspace.id)
      .maybeSingle(),
    supabase
      .from("ai_messages")
      .select("id, role, content, created_at")
      .eq("conversation_id", conversationId)
      .eq("workspace_id", ctx.workspace.id)
      .order("created_at")
      .limit(100),
    resolveChatModel(ctx),
  ]);
  if (!conversation) notFound();

  const initialMessages: UIMessage[] = (rows ?? [])
    .filter((row) => row.role === "user" || row.role === "assistant")
    .map((row) => ({
      id: row.id,
      role: row.role as "user" | "assistant",
      parts: [{ type: "text", text: row.content }],
    }));

  return (
    <div className="flex w-full flex-1 flex-col space-y-4 lg:mx-auto lg:max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold tracking-tight">
            {conversation.title}
          </h1>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/app/ai">New chat</Link>
        </Button>
      </div>

      <AnalystChat
        conversationId={conversation.id}
        initialMessages={initialMessages}
        hasProvider={Boolean(resolved)}
      />
    </div>
  );
}
