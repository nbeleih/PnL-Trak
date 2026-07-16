import { requireOnboarded } from "@/lib/auth/context";
import { BottomNav } from "@/components/shell/bottom-nav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireOnboarded();

  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-28 pt-4">
        {children}
      </div>
      <BottomNav />
    </div>
  );
}
