import { requireOnboarded } from "@/lib/auth/context";
import { BottomNav } from "@/components/shell/bottom-nav";
import { Sidebar } from "@/components/shell/sidebar";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireOnboarded();

  return (
    <div className="flex min-h-dvh flex-1 flex-col lg:flex-row">
      <Sidebar displayName={ctx.profile.display_name} email={ctx.email} />
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-28 pt-4 lg:mx-0 lg:max-w-4xl lg:px-10 lg:pb-16 lg:pt-8">
          {children}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
