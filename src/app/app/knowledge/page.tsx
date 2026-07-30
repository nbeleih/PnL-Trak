import Link from "next/link";
import { Suspense } from "react";

import { requireOnboarded } from "@/lib/auth/context";
import { listKnowledgeEntries } from "@/lib/knowledge/queries";
import {
  knowledgeEntryTypeLabels,
  type KnowledgeEntryType,
} from "@/lib/knowledge/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KnowledgeFiltersBar } from "@/components/knowledge/knowledge-filters";
import { SavedToast } from "./saved-toast";

export const metadata = { title: "Knowledge base" };

export default async function KnowledgePage({
  searchParams,
}: {
  searchParams: Promise<{
    type?: string;
    q?: string;
    archived?: string;
    saved?: string;
  }>;
}) {
  const params = await searchParams;
  await requireOnboarded();
  const showArchived = params.archived === "1";
  const entries = await listKnowledgeEntries({
    type: params.type,
    q: params.q,
    includeArchived: showArchived,
  });

  return (
    <div className="space-y-4 lg:mx-auto lg:w-full lg:max-w-4xl">
      <Suspense fallback={null}>
        <SavedToast />
      </Suspense>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Knowledge base
          </h1>
          <p className="text-sm text-muted-foreground">
            Teach the AI your setups, acronyms, and rules.
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/app/knowledge/new">Add entry</Link>
        </Button>
      </div>

      <KnowledgeFiltersBar
        defaults={{
          type: params.type ?? "all",
          q: params.q ?? "",
          archived: showArchived,
        }}
      />

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">
            {params.q || params.type ? "Nothing matches" : "No entries yet"}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            {params.q || params.type
              ? "Try a different search or type filter."
              : "Start with the basics: “FVG means Fair Value Gap”, your A+ setup definition, or a rule you keep breaking."}
          </p>
          <Button asChild className="mt-4">
            <Link href="/app/knowledge/new">Add your first entry</Link>
          </Button>
        </div>
      ) : (
        <ul className="divide-y rounded-xl border">
          {entries.map((entry) => (
            <li key={entry.id}>
              <Link
                href={`/app/knowledge/${entry.id}`}
                className="block p-4 transition-colors hover:bg-accent active:bg-accent"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium">{entry.title}</span>
                  <Badge variant="secondary">
                    {knowledgeEntryTypeLabels[
                      entry.entry_type as KnowledgeEntryType
                    ] ?? entry.entry_type}
                  </Badge>
                  {entry.archived_at ? (
                    <Badge variant="outline">Archived</Badge>
                  ) : null}
                  {entry.current_version > 1 ? (
                    <span className="text-xs text-muted-foreground">
                      v{entry.current_version}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {entry.body}
                </p>
                {entry.tags.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {entry.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
