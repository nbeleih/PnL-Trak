import type { Metadata } from "next";

import {
  ImportMock,
  AiChatMock,
} from "@/components/marketing/product-visuals";
import {
  DetailRow,
  FactGrid,
  PageCta,
  PageHero,
} from "@/components/marketing/page-kit";

export const metadata: Metadata = {
  title: "Bulk entry",
  description:
    "Log trades the way you talk. Describe a whole session in plain English, review the structured trades PnL Trak extracts, and confirm before anything is saved.",
};

export default function BulkEntryPage() {
  return (
    <>
      <PageHero
        eyebrow="Bulk entry"
        title={
          <>
            Log a whole session
            <br />
            in one sentence
          </>
        }
        blurb="Type or paste how the day went and PnL Trak turns it into structured trades. You review and edit everything before a single row is written, so the record always stays yours."
        visual={<ImportMock />}
      />

      <DetailRow
        title="Describe it, don't format it"
        body="No rigid syntax to memorize. Write the way you would tell a trading buddy what happened, and the parser pulls out the symbol, direction, P&L, and the note behind each trade."
        points={[
          "Handles several trades in a single block of text",
          "Reads profit and loss from natural phrasing",
          "Keeps your wording as the note on each trade",
        ]}
        visual={<AiChatMock />}
      />

      <DetailRow
        flip
        title="Nothing is saved until you say so"
        body="Extraction is a draft, not a commit. Every parsed trade lands in a review step where you can fix a number, drop a row, or adjust a detail before it ever touches your journal."
        points={[
          "Review each extracted trade side by side with your text",
          "Edit or discard anything that looks off",
          "Confirm once, and only then does it save",
        ]}
        visual={<ImportMock />}
      />

      <FactGrid
        eyebrow="Fast when you want it, careful when it counts"
        title="Entry that respects your data"
        facts={[
          {
            title: "Two ways in",
            body: "Describe a session for speed, or use the full manual form when you want precise control over every field. Both feed the same journal.",
          },
          {
            title: "Conflict checks",
            body: "If an outcome and its P&L disagree, like a stop-loss that shows a profit, you get a nudge to double-check the sign before saving.",
          },
          {
            title: "Import history",
            body: "Every bulk entry is logged with its status, so you can see what was imported, what needs review, and what was discarded.",
          },
          {
            title: "Bring your own key",
            body: "Extraction runs on your own OpenAI or Anthropic key, or on the app's provider if you would rather not configure one.",
          },
          {
            title: "Your workspace only",
            body: "Parsed trades are written into your private, database-isolated workspace and nowhere else.",
          },
          {
            title: "Correct by construction",
            body: "Saved trades flow through the same calculations as manual ones, so your stats stay consistent no matter how a trade got in.",
          },
        ]}
      />

      <PageCta
        title="Turn today's notes into a clean journal"
        blurb="Describe your session and review the result in seconds. Free to start, no card required."
      />
    </>
  );
}
