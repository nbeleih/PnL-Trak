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
        {/* The viewport is rendered edge-to-edge (viewportFit: "cover"), so the
            top padding has to clear the status bar / Dynamic Island itself. */}
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-28 pt-[calc(env(safe-area-inset-top)_+_1rem)] lg:max-w-6xl lg:px-12 lg:pb-16 lg:pt-8 2xl:max-w-7xl">
          {children}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
