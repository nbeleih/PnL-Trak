import { z } from "zod"

export const knowledgeEntryTypeValues = [
  "strategy_overview",
  "setup_definition",
  "acronym",
  "term",
  "trading_rule",
  "checklist",
  "market_condition",
  "mistake_definition",
  "example_trade",
  "general_note",
] as const

export type KnowledgeEntryType = (typeof knowledgeEntryTypeValues)[number]

export const knowledgeEntryTypeLabels: Record<KnowledgeEntryType, string> = {
  strategy_overview: "Strategy overview",
  setup_definition: "Setup definition",
  acronym: "Acronym",
  term: "Term / phrase",
  trading_rule: "Trading rule",
  checklist: "Checklist",
  market_condition: "Market condition",
  mistake_definition: "Mistake definition",
  example_trade: "Example trade",
  general_note: "General note",
}

export const knowledgeEntrySchema = z.object({
  entryType: z.enum(knowledgeEntryTypeValues),
  title: z.string().trim().min(1, "Enter a title").max(200),
  body: z.string().trim().min(1, "Explain it — this is what the AI reads").max(20_000),
  exampleUsage: z.string().trim().max(5_000).optional(),
  // Comma-separated in the form, stored as text[].
  tags: z
    .string()
    .max(500)
    .optional()
    .transform((raw) =>
      (raw ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 20)
    ),
})

export type KnowledgeEntryValues = z.infer<typeof knowledgeEntrySchema>
