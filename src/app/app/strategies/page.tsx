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

  const [strategiesRes, setupsRes] = await Promise.all([
    strategiesQuery,
    setupsQuery,
  ]);

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Strategies & setups
        </h1>
        <p className="text-sm text-muted-foreground">
          Setups tag your trades; strategies group setups. Both feed the
          dashboard and the AI analyst.
        </p>
      </div>
      <StrategiesManager
        strategies={strategiesRes.data ?? []}
        setups={setupsRes.data ?? []}
        showArchived={showArchived}
      />
    </div>
  );
}
