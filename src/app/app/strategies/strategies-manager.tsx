"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useActionState, useRef, useTransition } from "react";
import { BookOpen, Plus } from "lucide-react";
import { toast } from "sonner";

import {
  addSetupFromDefinition,
  addStrategyFromDefinition,
  createSetup,
  createStrategy,
  setSetupArchived,
  setStrategyArchived,
  type StrategyActionState,
} from "@/lib/strategies/actions";
import { Badge } from "@/components/ui/badge";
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
import { Switch } from "@/components/ui/switch";

const initialState: StrategyActionState = { error: null };

type Strategy = {
  id: string;
  name: string;
  description: string | null;
  archived_at: string | null;
};
type Setup = {
  id: string;
  name: string;
  description: string | null;
  strategy_id: string | null;
  archived_at: string | null;
};
/** A knowledge-base entry that defines a strategy or setup, matched by name. */
type Definition = { id: string; title: string };

type Props = {
  strategies: Strategy[];
  setups: Setup[];
  strategyDefs: Definition[];
  setupDefs: Definition[];
  showArchived: boolean;
};

const norm = (name: string) => name.trim().toLowerCase();

/**
 * The link under each tag: to its knowledge-base definition when one exists,
 * or to a prefilled "new entry" form to write one when it doesn't.
 */
function DefinitionLink({
  def,
  name,
  type,
}: {
  def: Definition | undefined;
  name: string;
  type: "strategy_overview" | "setup_definition";
}) {
  if (def) {
    return (
      <Link
        href={`/app/knowledge/${def.id}`}
        className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
      >
        <BookOpen className="size-3" aria-hidden />
        View definition
      </Link>
    );
  }
  return (
    <Link
      href={`/app/knowledge/new?type=${type}&title=${encodeURIComponent(name)}`}
      className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
    >
      <Plus className="size-3" aria-hidden />
      Add definition
    </Link>
  );
}

export function StrategiesManager({
  strategies,
  setups,
  strategyDefs,
  setupDefs,
  showArchived,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [archiving, startArchive] = useTransition();
  const [promoting, startPromote] = useTransition();

  // Match tags to their knowledge-base definitions (and back) by name, so each
  // side can point at the other.
  const strategyDefByName = new Map(strategyDefs.map((d) => [norm(d.title), d]));
  const setupDefByName = new Map(setupDefs.map((d) => [norm(d.title), d]));
  const strategyTagNames = new Set(strategies.map((s) => norm(s.name)));
  const setupTagNames = new Set(setups.map((s) => norm(s.name)));
  // Definitions the user wrote in the knowledge base that aren't tags yet —
  // this is exactly the "I added strategies there but they're not here" case.
  const unlinkedStrategyDefs = strategyDefs.filter(
    (d) => !strategyTagNames.has(norm(d.title))
  );
  const unlinkedSetupDefs = setupDefs.filter(
    (d) => !setupTagNames.has(norm(d.title))
  );

  function promote(kind: "strategy" | "setup", name: string) {
    startPromote(async () => {
      const result =
        kind === "strategy"
          ? await addStrategyFromDefinition(name)
          : await addSetupFromDefinition(name);
      if (result.error) toast.error(result.error);
      else toast.success(`Added “${name}”`);
    });
  }

  const strategyFormRef = useRef<HTMLFormElement>(null);
  const [strategyState, strategyAction, strategyPending] = useActionState(
    async (prev: StrategyActionState, formData: FormData) => {
      const result = await createStrategy(prev, formData);
      if (!result.error) strategyFormRef.current?.reset();
      return result;
    },
    initialState
  );

  const setupFormRef = useRef<HTMLFormElement>(null);
  const [setupState, setupAction, setupPending] = useActionState(
    async (prev: StrategyActionState, formData: FormData) => {
      const result = await createSetup(prev, formData);
      if (!result.error) setupFormRef.current?.reset();
      return result;
    },
    initialState
  );

  function toggleArchived(
    kind: "strategy" | "setup",
    id: string,
    archived: boolean
  ) {
    startArchive(async () => {
      const result =
        kind === "strategy"
          ? await setStrategyArchived(id, archived)
          : await setSetupArchived(id, archived);
      if (result.error) toast.error(result.error);
      else toast.success(archived ? "Archived" : "Restored");
    });
  }

  const strategyName = (id: string | null) =>
    strategies.find((s) => s.id === id)?.name;

  return (
    <div className="space-y-8">
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <Switch
          checked={showArchived}
          onCheckedChange={(checked) =>
            router.replace(`${pathname}${checked ? "?archived=1" : ""}`)
          }
          aria-label="Show archived"
        />
        Show archived
      </label>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Strategies</h2>
        {strategies.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            No strategies yet.
          </p>
        ) : (
          <ul className="divide-y rounded-xl border">
            {strategies.map((strategy) => (
              <li
                key={strategy.id}
                className="flex items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="font-medium">
                    {strategy.name}
                    {strategy.archived_at ? (
                      <Badge variant="outline" className="ml-2">
                        Archived
                      </Badge>
                    ) : null}
                  </p>
                  {strategy.description ? (
                    <p className="truncate text-sm text-muted-foreground">
                      {strategy.description}
                    </p>
                  ) : null}
                  <div>
                    <DefinitionLink
                      def={strategyDefByName.get(norm(strategy.name))}
                      name={strategy.name}
                      type="strategy_overview"
                    />
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={archiving}
                  onClick={() =>
                    toggleArchived(
                      "strategy",
                      strategy.id,
                      !strategy.archived_at
                    )
                  }
                >
                  {strategy.archived_at ? "Restore" : "Archive"}
                </Button>
              </li>
            ))}
          </ul>
        )}

        {unlinkedStrategyDefs.length > 0 ? (
          <div className="space-y-2 rounded-xl border border-dashed p-4">
            <div className="flex items-center gap-2">
              <BookOpen className="size-4 text-muted-foreground" aria-hidden />
              <p className="text-sm font-medium">In your knowledge base</p>
            </div>
            <p className="text-xs text-muted-foreground">
              Defined in your knowledge base but not a tag yet. Add one to start
              tagging trades with it.
            </p>
            <ul className="space-y-1">
              {unlinkedStrategyDefs.map((def) => (
                <li
                  key={def.id}
                  className="flex items-center justify-between gap-3"
                >
                  <Link
                    href={`/app/knowledge/${def.id}`}
                    className="min-w-0 flex-1 truncate text-sm hover:underline"
                  >
                    {def.title}
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={promoting}
                    onClick={() => promote("strategy", def.title)}
                  >
                    Add as strategy
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <form
          ref={strategyFormRef}
          action={strategyAction}
          className="space-y-3 rounded-xl border p-4"
        >
          <p className="text-sm font-medium">Add strategy</p>
          <div className="space-y-2">
            <Label htmlFor="strategy-name">Name</Label>
            <Input
              id="strategy-name"
              name="name"
              required
              maxLength={80}
              placeholder="e.g. Liquidity Sweep Model"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="strategy-description">Description (optional)</Label>
            <Input
              id="strategy-description"
              name="description"
              maxLength={2000}
            />
          </div>
          {strategyState.error ? (
            <p role="alert" className="text-sm text-destructive">
              {strategyState.error}
            </p>
          ) : null}
          <Button type="submit" size="sm" disabled={strategyPending}>
            {strategyPending ? "Adding…" : "Add strategy"}
          </Button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Setups</h2>
        {setups.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            No setups yet — they&apos;re also created automatically when you
            type a new setup name on a trade.
          </p>
        ) : (
          <ul className="divide-y rounded-xl border">
            {setups.map((setup) => (
              <li
                key={setup.id}
                className="flex items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="font-medium">
                    {setup.name}
                    {setup.archived_at ? (
                      <Badge variant="outline" className="ml-2">
                        Archived
                      </Badge>
                    ) : null}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {strategyName(setup.strategy_id) ?? "No strategy"}
                    {setup.description ? ` · ${setup.description}` : ""}
                  </p>
                  <div>
                    <DefinitionLink
                      def={setupDefByName.get(norm(setup.name))}
                      name={setup.name}
                      type="setup_definition"
                    />
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={archiving}
                  onClick={() =>
                    toggleArchived("setup", setup.id, !setup.archived_at)
                  }
                >
                  {setup.archived_at ? "Restore" : "Archive"}
                </Button>
              </li>
            ))}
          </ul>
        )}

        {unlinkedSetupDefs.length > 0 ? (
          <div className="space-y-2 rounded-xl border border-dashed p-4">
            <div className="flex items-center gap-2">
              <BookOpen className="size-4 text-muted-foreground" aria-hidden />
              <p className="text-sm font-medium">In your knowledge base</p>
            </div>
            <p className="text-xs text-muted-foreground">
              Defined in your knowledge base but not a tag yet. Add one to start
              tagging trades with it.
            </p>
            <ul className="space-y-1">
              {unlinkedSetupDefs.map((def) => (
                <li
                  key={def.id}
                  className="flex items-center justify-between gap-3"
                >
                  <Link
                    href={`/app/knowledge/${def.id}`}
                    className="min-w-0 flex-1 truncate text-sm hover:underline"
                  >
                    {def.title}
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={promoting}
                    onClick={() => promote("setup", def.title)}
                  >
                    Add as setup
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <form
          ref={setupFormRef}
          action={setupAction}
          className="space-y-3 rounded-xl border p-4"
        >
          <p className="text-sm font-medium">Add setup</p>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="setup-name">Name</Label>
              <Input
                id="setup-name"
                name="name"
                required
                maxLength={80}
                placeholder="e.g. A+ Long"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="setup-strategy">Strategy</Label>
              <Select
                name="strategyId"
                items={{
                  none: "No strategy",
                  ...Object.fromEntries(
                    strategies
                      .filter((s) => !s.archived_at)
                      .map((s) => [s.id, s.name])
                  ),
                }}
                defaultValue="none"
              >
                <SelectTrigger id="setup-strategy" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No strategy</SelectItem>
                  {strategies
                    .filter((s) => !s.archived_at)
                    .map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="setup-description">Description (optional)</Label>
            <Input id="setup-description" name="description" maxLength={2000} />
          </div>
          {setupState.error ? (
            <p role="alert" className="text-sm text-destructive">
              {setupState.error}
            </p>
          ) : null}
          <Button type="submit" size="sm" disabled={setupPending}>
            {setupPending ? "Adding…" : "Add setup"}
          </Button>
        </form>
      </section>
    </div>
  );
}
