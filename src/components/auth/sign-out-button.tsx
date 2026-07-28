import { LogOut } from "lucide-react";

import { signOut } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

type Props = {
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  className?: string;
  /** Show the leading icon (defaults to true). */
  showIcon?: boolean;
};

/**
 * Sign-out control backed by the `signOut` server action. Renders as a real
 * form submit button so it works with keyboard and assistive tech without any
 * client-side JavaScript.
 */
export function SignOutButton({
  variant = "outline",
  size,
  className,
  showIcon = true,
}: Props) {
  return (
    <form action={signOut}>
      <Button type="submit" variant={variant} size={size} className={className}>
        {showIcon ? <LogOut aria-hidden /> : null}
        Sign out
      </Button>
    </form>
  );
}
