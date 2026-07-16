import { notFound } from "next/navigation";
import { format, parseISO } from "date-fns";

import { requireOnboarded } from "@/lib/auth/context";
import { updateKnowledgeEntry } from "@/lib/knowledge/actions";
import { getKnowledgeEntry } from "@/lib/knowledge/queries";
import {
  knowledgeEntryTypeLabels,
  type KnowledgeEntryType,
} from "@/lib/knowledge/schema";
import { Badge } from "@/components/ui/badge";
import { EntryForm } from "@/components/knowledge/entry-form";
import { ArchiveEntryButton } from "./archive-button";

export const metadata = { title: "Knowledge entry" };

export default async function KnowledgeEntryPage({
  params,
}: {
  params: Promise<{ entryId: string }>;
}) {
  const { entryId } = await params;
  await requireOnboarded();
  const { entry, versions } = await getKnowledgeEntry(entryId);
  if (!entry) notFound();

  const boundAction = updateKnowledgeEntry.bind(null, entry.id);

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-2xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight">
              {entry.title}
            </h1>
            {entry.archived_at ? (
              <Badge variant="outline">Archived</Badge>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">
            {knowledgeEntryTypeLabels[entry.entry_type as KnowledgeEntryType]}{" "}
            · v{entry.current_version}
          </p>
        </div>
        <ArchiveEntryButton
          entryId={entry.id}
          archived={Boolean(entry.archived_at)}
        />
      </div>

      <EntryForm
        action={boundAction}
        defaults={{
          entryType: entry.entry_type,
          title: entry.title,
          body: entry.body,
          exampleUsage: entry.example_usage ?? "",
          tags: entry.tags.join(", "),
        }}
        submitLabel="Save changes"
        cancelHref="/app/knowledge"
      />

      {versions.length > 0 ? (
        <div className="space-y-2">
          <h2 className="text-sm font-medium">Previous versions</h2>
          <ul className="divide-y rounded-xl border">
            {versions.map((version) => (
              <li key={version.version} className="space-y-1 p-4">
                <p className="text-xs text-muted-foreground">
                  v{version.version} ·{" "}
                  {format(parseISO(version.created_at), "MMM d, yyyy HH:mm")}
                </p>
                <p className="text-sm font-medium">{version.title}</p>
                <p className="line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">
                  {version.body}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
