import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireOnboarded } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { hasTranscriptionProvider } from "@/lib/ai/providers";
import { formatPnl, pnlToneClass } from "@/lib/format";
import { resolveUserSymbols } from "@/lib/trades/symbols";
import { defaultAccountId, listAccounts } from "@/lib/trades/queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ImportReview,
  type ReviewRecord,
} from "@/components/import/import-review";
import { ImportForm } from "@/components/import/import-form";

export const metadata = { title: "Review import" };

type ParsedBlob = {
  tradeDate?: string | null;
  symbol?: string | null;
  direction?: string | null;
  outcome?: string | null;
  pnlAmount?: number | null;
  setupNames?: string[];
  notes?: string | null;
  sourceTextFragment?: string | null;
  confidence?: number | null;
  fieldConfidence?: { field: string; confidence: number }[];
  warnings?: string[];
  duplicate?: ReviewRecord["duplicate"];
};

export default async function ImportDetailPage({
  params,
}: {
  params: Promise<{ importId: string }>;
}) {
  const { importId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(importId)) notFound();

  const ctx = await requireOnboarded();
  const supabase = await createClient();

  const [{ data: importRow }, { data: recordRows }, voiceAvailable, accounts] =
    await Promise.all([
      supabase
        .from("natural_language_imports")
        .select("id, source_text, status, error, parsed_result, created_at")
        .eq("id", importId)
        .eq("workspace_id", ctx.workspace.id)
        .maybeSingle(),
      supabase
        .from("natural_language_import_records")
        .select("id, record_index, parsed, status, trade_id, confidence")
        .eq("import_id", importId)
        .eq("workspace_id", ctx.workspace.id)
        .order("record_index"),
      // A failed import re-renders the entry form below; someone recovering
      // from a bad dictation should be able to re-dictate.
      hasTranscriptionProvider(ctx),
      listAccounts(),
    ]);
  if (!importRow) notFound();

  const parsedMeta = (importRow.parsed_result ?? {}) as {
    unresolvedQuestions?: string[];
    warnings?: string[];
  };

  if (importRow.status === "failed") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Import failed
          </h1>
          <p className="text-sm text-muted-foreground">
            Your original text is below — adjust it and try again.
          </p>
        </div>
        <ImportForm
          defaultText={importRow.source_text}
          voiceAvailable={voiceAvailable}
        />
      </div>
    );
  }

  if (
    importRow.status === "confirmed" ||
    importRow.status === "partially_confirmed"
  ) {
    const confirmed = (recordRows ?? []).filter(
      (r) => r.status === "confirmed" && r.trade_id
    );
    const rejected = (recordRows ?? []).filter((r) => r.status === "rejected");
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Import complete
          </h1>
          <p className="text-sm text-muted-foreground">
            {confirmed.length} trade{confirmed.length === 1 ? "" : "s"} saved
            {rejected.length > 0 ? ` · ${rejected.length} skipped` : ""}.
          </p>
        </div>
        <ul className="divide-y rounded-xl border">
          {confirmed.map((record) => {
            const parsed = record.parsed as ParsedBlob;
            return (
              <li key={record.id}>
                <Link
                  href={`/app/trades/${record.trade_id}`}
                  className="flex items-center gap-3 p-4 transition-colors hover:bg-accent active:bg-accent"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-medium">{parsed.symbol}</span>
                    <Badge variant="secondary" className="ml-2 uppercase">
                      {parsed.direction === "not_applicable"
                        ? "—"
                        : parsed.direction}
                    </Badge>
                    <p className="text-xs text-muted-foreground">
                      {parsed.tradeDate}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-semibold tabular-nums ${pnlToneClass(parsed.pnlAmount ?? 0)}`}
                  >
                    {formatPnl(
                      parsed.pnlAmount ?? 0,
                      ctx.preferences.default_currency,
                      ctx.preferences.number_locale
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/app/import">New import</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/app/trades">All trades</Link>
          </Button>
        </div>
      </div>
    );
  }

  // parsed / reviewing → editable review screen
  const records: ReviewRecord[] = (recordRows ?? [])
    .filter((record) => record.status === "pending")
    .map((record) => {
      const parsed = record.parsed as ParsedBlob;
      return {
        recordId: record.id,
        sourceTextFragment: parsed.sourceTextFragment ?? null,
        tradeDate: parsed.tradeDate ?? null,
        symbol: parsed.symbol ?? null,
        direction: parsed.direction ?? null,
        outcome: parsed.outcome ?? null,
        pnlAmount: parsed.pnlAmount ?? null,
        setupName: parsed.setupNames?.[0] ?? "",
        notes: parsed.notes ?? "",
        confidence: record.confidence,
        lowConfidenceFields: (parsed.fieldConfidence ?? [])
          .filter((f) => f.confidence < 0.7)
          .map((f) => f.field),
        warnings: parsed.warnings ?? [],
        duplicate: parsed.duplicate ?? null,
      };
    });

  return (
    <div className="space-y-6 lg:mx-auto lg:w-full lg:max-w-3xl">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-1">
          <Link href="/app/import">
            <ArrowLeft className="size-4" aria-hidden />
            AI bulk entry
          </Link>
        </Button>
        <h1 className="text-xl font-semibold tracking-tight">
          Review extracted trades
        </h1>
        <p className="text-sm text-muted-foreground">
          {records.length} {records.length === 1 ? "trade" : "trades"} found.
          Edit
          anything, untick what you don&apos;t want — nothing is saved until
          you confirm.
        </p>
      </div>
      <ImportReview
        importId={importRow.id}
        records={records}
        unresolvedQuestions={parsedMeta.unresolvedQuestions ?? []}
        importWarnings={parsedMeta.warnings ?? []}
        symbols={resolveUserSymbols(ctx.preferences.symbols)}
        accounts={accounts}
        defaultAccountId={defaultAccountId(accounts) ?? null}
      />
    </div>
  );
}
