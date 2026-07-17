"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { setShowWeekends } from "@/lib/settings/actions";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function WeekendToggle({ show }: { show: boolean }) {
  const router = useRouter();
  const [optimistic, setOptimistic] = useState(show);
  const [, startTransition] = useTransition();

  return (
    <label className="flex items-center gap-2">
      <Label className="text-sm font-normal text-muted-foreground">
        Weekends
      </Label>
      <Switch
        checked={optimistic}
        onCheckedChange={(checked) => {
          setOptimistic(checked);
          startTransition(async () => {
            const result = await setShowWeekends(checked);
            if (result.error) {
              setOptimistic(!checked);
              toast.error(result.error);
              return;
            }
            router.refresh();
          });
        }}
        aria-label="Show weekends on the calendar"
      />
    </label>
  );
}
