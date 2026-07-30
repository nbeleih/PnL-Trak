import Link from "next/link";

import { requireOnboarded } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import {
  hasTranscriptionProvider,
  resolveChatModel,
} from "@/lib/ai/providers";
import { formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ImportForm } from "@/components/import/import-form";

export const metadata = { title: "AI bulk entry" };

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  parsed: "Needs review",
  reviewing: "Needs review",
  confirmed: "Imported",
  partially_confirmed: "Partially imported",
  discarded: "Discarded",
  failed: "Failed",
};

export default async function ImportPage() {
  const ctx = await requireOnboarded();
  const supabase = await createClient();

  const [resolved, voiceAvailable, { data: history }] = await Promise.all([
    resolveChatModel(ctx, "import"),
    hasTranscriptionProvider(ctx),
    supabase
      .from("natural_language_imports")
      .select("id, source_text, status, created_at")
      .eq("workspace_id", ctx.workspace.id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-3xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">AI bulk entry</h1>
        <p className="text-sm text-muted-foreground">
          {resolved
            ? `Using ${resolved.modelId}`
            : "Describe trades in plain English; review before anything is saved."}
        </p>
      </div>

      {!resolved ? (
        <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 text-sm">
          <p className="font-medium">No AI provider configured</p>
          <p className="mt-1 text-muted-foreground">
            Bulk entry needs an OpenAI or Anthropic API key.
          </p>
          <Button asChild size="sm" className="mt-3">
            <Link href="/app/settings/integrations">Set up AI</Link>
          </Button>
        </div>
      ) : (
        <ImportForm voiceAvailable={voiceAvailable} />
      )}

      {history && history.length > 0 ? (
        <div className="space-y-2">
          <h2 className="text-sm font-medium">Recent imports</h2>
          <ul className="divide-y rounded-xl border">
            {history.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/app/import/${item.id}`}
                  className="flex items-center gap-3 p-3 transition-colors hover:bg-accent active:bg-accent"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{item.source_text}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(item.created_at)}
                    </p>
                  </div>
                  <Badge
                    variant={
                      item.status === "failed"
                        ? "destructive"
                        : item.status === "parsed" || item.status === "reviewing"
                          ? "default"
                          : "secondary"
                    }
                  >
                    {STATUS_LABELS[item.status] ?? item.status}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
