"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { setKnowledgeEntryArchived } from "@/lib/knowledge/actions";
import { Button } from "@/components/ui/button";

export function ArchiveEntryButton({
  entryId,
  archived,
}: {
  entryId: string;
  archived: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onClick() {
    startTransition(async () => {
      const result = await setKnowledgeEntryArchived(entryId, !archived);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(
        archived
          ? "Entry restored — the AI can use it again."
          : "Entry archived — the AI will ignore it."
      );
      router.refresh();
    });
  }

  return (
    <Button variant="outline" size="sm" onClick={onClick} disabled={pending}>
      {pending ? "Working…" : archived ? "Restore" : "Archive"}
    </Button>
  );
}
