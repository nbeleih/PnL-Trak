import type { Metadata } from "next";

import {
  AiChatMock,
  ConversationListMock,
  KnowledgeMock,
} from "@/components/marketing/product-visuals";
import {
  DetailRow,
  FactGrid,
  PageCta,
  PageHero,
} from "@/components/marketing/page-kit";

export const metadata: Metadata = {
  title: "AI Analyst",
  description:
    "An AI analyst grounded in your own journal. Ask what is working in plain language and get answers backed by your real trades, with the numbers computed, not guessed.",
};

export default function AiAnalystPage() {
  return (
    <>
      <PageHero
        eyebrow="AI Analyst"
        title={
          <>
            An analyst that has
            <br />
            read every trade
          </>
        }
        blurb="Ask your journal a question in plain language. The analyst reads your own trades, setups, and rules, then answers with statistics it computed and links to the exact trades behind them."
        visual={<AiChatMock />}
      />

      <DetailRow
        title="Grounded, not guessing"
        body="Every number the analyst gives you comes from the same deterministic engine that powers your dashboard. It cannot invent a win rate. When it makes a claim, it shows you the trades it used."
        points={[
          "Answers cite the specific trades behind them",
          "Statistics are computed from your data, never estimated",
          "Ask follow-ups; the conversation keeps your context",
        ]}
        visual={<ConversationListMock />}
      />

      <DetailRow
        flip
        title="Teach it your trading language"
        body="Your setups and acronyms are yours. Add them to a knowledge base once and the analyst speaks your language, so a question about your A+ setup means exactly what you mean by it."
        points={[
          "Define setups, rules, and acronyms in your own words",
          "The analyst uses them to interpret your questions",
          "Semantic search activates when an OpenAI key is set",
        ]}
        visual={<KnowledgeMock />}
      />

      <FactGrid
        eyebrow="On your terms"
        title="Private, portable, and under your control"
        facts={[
          {
            title: "Bring your own key",
            body: "Connect your own OpenAI or Anthropic key so requests run on your account, or use the app's provider to get started with nothing to configure.",
          },
          {
            title: "Your data stays yours",
            body: "The analyst only ever reads your workspace, isolated at the database level. Nothing is shared across accounts.",
          },
          {
            title: "Keys are encrypted",
            body: "Any key you store is encrypted at rest with a server-only key, never exposed to the browser.",
          },
          {
            title: "Historical, not advisory",
            body: "The analyst explains what already happened in your journal. It does not predict markets or give financial advice.",
          },
          {
            title: "Conversations you can revisit",
            body: "Past questions are saved, so you can pick a thread back up instead of re-asking from scratch.",
          },
          {
            title: "Honest about small samples",
            body: "When there are too few trades to be conclusive, it says so instead of dressing up noise as an edge.",
          },
        ]}
      />

      <PageCta
        title="Ask your journal your first question"
        blurb="Log a few trades, then ask what is working. Free to start, no card required."
      />
    </>
  );
}
