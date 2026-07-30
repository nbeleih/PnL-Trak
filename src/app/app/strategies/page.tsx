import { requireOnboarded } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { StrategiesManager } from "./strategies-manager";

export const metadata = { title: "Strategies & setups" };

export default async function StrategiesPage({
  searchParams,
}: {
  searchParams: Promise<{ archived?: string }>;
}) {
  const params = await searchParams;
  const ctx = await requireOnboarded();
  const supabase = await createClient();
  const showArchived = params.archived === "1";

  let strategiesQuery = supabase
    .from("strategies")
    .select("id, name, description, archived_at")
    .eq("workspace_id", ctx.workspace.id)
    .order("name");
  let setupsQuery = supabase
    .from("trade_setups")
    .select("id, name, description, strategy_id, archived_at")
    .eq("workspace_id", ctx.workspace.id)
    .order("name");
  if (!showArchived) {
    strategiesQuery = strategiesQuery.is("archived_at", null);
    setupsQuery = setupsQuery.is("archived_at", null);
  }

  // Knowledge-base definitions the user has written for their setups and
  // strategies. We match them to tags by name to show whether each tag is
  // explained to the AI — and to surface definitions that aren't tags yet.
  const definitionsQuery = supabase
    .from("knowledge_entries")
    .select("id, title, entry_type")
    .eq("workspace_id", ctx.workspace.id)
    .is("archived_at", null)
    .in("entry_type", ["strategy_overview", "setup_definition"])
    .order("title");

  const [strategiesRes, setupsRes, definitionsRes] = await Promise.all([
    strategiesQuery,
    setupsQuery,
    definitionsQuery,
  ]);

  const definitions = definitionsRes.data ?? [];
  const strategyDefs = definitions
    .filter((d) => d.entry_type === "strategy_overview")
    .map((d) => ({ id: d.id, title: d.title }));
  const setupDefs = definitions
    .filter((d) => d.entry_type === "setup_definition")
    .map((d) => ({ id: d.id, title: d.title }));

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Strategies & setups
        </h1>
        <p className="text-sm text-muted-foreground">
          Setups tag your trades; strategies group setups. Both feed the
          dashboard and the AI analyst. Link one to a knowledge-base definition
          to teach the AI what it means.
        </p>
      </div>
      <StrategiesManager
        strategies={strategiesRes.data ?? []}
        setups={setupsRes.data ?? []}
        strategyDefs={strategyDefs}
        setupDefs={setupDefs}
        showArchived={showArchived}
      />
    </div>
  );
}
