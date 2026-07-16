import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <h1 className="text-xl font-semibold tracking-tight">Page not found</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        That page doesn&apos;t exist — or it belongs to someone else&apos;s
        journal.
      </p>
      <Button asChild>
        <Link href="/app/dashboard">Go to dashboard</Link>
      </Button>
    </main>
  );
}
