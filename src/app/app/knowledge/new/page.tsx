import { requireOnboarded } from "@/lib/auth/context";
import { createKnowledgeEntry } from "@/lib/knowledge/actions";
import { EntryForm } from "@/components/knowledge/entry-form";

export const metadata = { title: "New knowledge entry" };

export default async function NewKnowledgeEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; title?: string }>;
}) {
  await requireOnboarded();
  const params = await searchParams;

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">New entry</h1>
        <p className="text-sm text-muted-foreground">
          The AI retrieves this when it reads your notes and answers questions.
        </p>
      </div>
      <EntryForm
        action={createKnowledgeEntry}
        defaults={{
          entryType: params.type ?? "setup_definition",
          title: params.title ?? "",
          body: "",
          exampleUsage: "",
          tags: "",
        }}
        submitLabel="Save entry"
        cancelHref="/app/knowledge"
      />
    </div>
  );
}
