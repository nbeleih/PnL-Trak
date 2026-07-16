import { requireOnboarded } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { envKeyFor } from "@/lib/ai/providers";
import { listConnectionModels } from "@/lib/integrations/actions";
import { IntegrationsManager } from "./integrations-manager";

export const metadata = { title: "AI integrations" };

export default async function IntegrationsPage() {
  const ctx = await requireOnboarded();
  const supabase = await createClient();

  // Deliberately never selects encrypted_key.
  const { data: connections } = await supabase
    .from("ai_provider_connections")
    .select("provider, key_hint, chat_model, is_default, last_verified_at")
    .eq("workspace_id", ctx.workspace.id)
    .order("provider");

  // Live model lists per connection (null when the key can't list models).
  const [anthropicModels, openaiModels] = await Promise.all([
    connections?.some((c) => c.provider === "anthropic")
      ? listConnectionModels("anthropic")
      : Promise.resolve(null),
    connections?.some((c) => c.provider === "openai")
      ? listConnectionModels("openai")
      : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          AI integrations
        </h1>
        <p className="text-sm text-muted-foreground">
          Bring your own OpenAI or Anthropic API key. Keys are encrypted at
          rest, used only on the server, and never shown again after saving.
        </p>
      </div>

      <IntegrationsManager
        connections={connections ?? []}
        modelOptions={{ anthropic: anthropicModels, openai: openaiModels }}
        envFallback={{
          openai: Boolean(envKeyFor("openai")),
          anthropic: Boolean(envKeyFor("anthropic")),
        }}
        aiIncludeNotes={ctx.preferences.ai_include_notes}
      />

      <p className="text-xs text-muted-foreground">
        Privacy: when you use the AI analyst or bulk entry, selected journal
        content (trades, stats, and — if enabled above — note text) is sent to
        your chosen provider under your API key and their data policies. You
        can remove a key at any time.
      </p>
    </div>
  );
}
