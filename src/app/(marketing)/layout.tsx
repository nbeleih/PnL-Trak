import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";

/**
 * Shared chrome for every public marketing page (home + feature pages). The
 * app routes under /app have their own shell and never use this layout. This is
 * a nested layout under the root layout, so it does not re-declare <html>/<body>
 * and does not trigger the multiple-root-layout full-reload caveat.
 */
export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
