import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/logo";

// Signed-in users are redirected to /app/dashboard by the middleware.
export default function LandingPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <div className="flex flex-col items-center gap-4">
        <h1 className="flex">
          <Logo size="lg" />
        </h1>
        <p className="mx-auto max-w-md text-balance text-muted-foreground">
          A trading journal for desktop and mobile, with an AI analyst that
          speaks your trading language.
        </p>
      </div>
      <div className="flex w-full max-w-xs flex-col gap-3">
        <Button asChild size="lg">
          <Link href="/signup">Create an account</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/login">Sign in</Link>
        </Button>
      </div>
      <p className="max-w-sm text-xs text-muted-foreground">
        PnL Trak provides historical analysis of your own journal. It does not
        provide financial advice.
      </p>
    </main>
  );
}
