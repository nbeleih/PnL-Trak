"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

/**
 * Confirms a save that happened on the page the user just left.
 *
 * Creating and editing an entry both redirect here, so the list itself is the
 * receipt — but a long list looks much the same before and after, hence the
 * toast. The flag is then dropped from the URL through the native history API
 * (which the router syncs with) rather than router.replace, so stripping it
 * costs no extra request and a refresh cannot re-announce a stale save.
 */
export function SavedToast() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const announced = useRef(false);

  useEffect(() => {
    if (searchParams.get("saved") !== "1" || announced.current) return;
    announced.current = true;
    toast.success("Entry saved");

    const next = new URLSearchParams(searchParams);
    next.delete("saved");
    const query = next.toString();
    window.history.replaceState(
      null,
      "",
      query ? `${pathname}?${query}` : pathname,
    );
  }, [pathname, searchParams]);

  return null;
}
