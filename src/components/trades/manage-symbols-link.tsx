import Link from "next/link";
import { Settings2 } from "lucide-react";

/**
 * Footer for every symbol dropdown: the list only holds what the user
 * configured, so it has to say where the rest of the instruments are.
 *
 * Opens in a new tab on purpose — these dropdowns sit inside half-filled
 * trade forms, and navigating away in place would discard what was typed.
 */
export function ManageSymbolsLink() {
  return (
    <div className="sticky bottom-0 border-t bg-popover p-1">
      <Link
        href="/app/settings/preferences"
        target="_blank"
        className="flex items-center gap-2 rounded-md px-1.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
      >
        <Settings2 className="size-4 shrink-0" aria-hidden />
        Add more instruments…
      </Link>
    </div>
  );
}
