import type { Metadata } from "next";

import { Hero } from "@/components/marketing/hero";
import {
  FeatureSections,
  HowItWorks,
  TrustBar,
} from "@/components/marketing/features";
import { FinalCta } from "@/components/marketing/final-cta";

export const metadata: Metadata = {
  description:
    "PnL Trak is a trading journal with a P&L calendar, deterministic analytics, and an AI analyst grounded in your own trades. Free to start.",
};

// Signed-in visitors are redirected to /app/dashboard by the middleware, so
// this page only ever renders for logged-out visitors. The site header and
// footer come from the (marketing) layout.
export default function LandingPage() {
  return (
    <>
      <Hero />
      <TrustBar />
      <FeatureSections />
      <HowItWorks />
      <FinalCta />
    </>
  );
}
