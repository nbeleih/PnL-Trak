"use client";

import { useActionState, useRef, useTransition } from "react";
import { toast } from "sonner";

import {
  archiveAccount,
  createAccount,
  type AccountState,
} from "@/lib/accounts/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AccountState = { error: null };

type Props = {
  accounts: { id: string; name: string; currency: string; is_default: boolean }[];
  defaultCurrency: string;
};

export function AccountsManager({ accounts, defaultCurrency }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    async (prev: AccountState, formData: FormData) => {
      const result = await createAccount(prev, formData);
      if (!result.error) formRef.current?.reset();
      return result;
    },
    initialState
  );
  const [archiving, startArchive] = useTransition();

  return (
    <div className="space-y-6">
      {accounts.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          No accounts yet — trades can still be logged without one.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {accounts.map((account) => (
            <li
              key={account.id}
              className="flex items-center justify-between gap-3 p-4"
            >
              <div>
                <p className="font-medium">
                  {account.name}
                  {account.is_default ? (
                    <Badge variant="secondary" className="ml-2">
                      Default
                    </Badge>
                  ) : null}
                </p>
                <p className="text-xs text-muted-foreground">
                  {account.currency}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                disabled={archiving}
                onClick={() =>
                  startArchive(async () => {
                    const result = await archiveAccount(account.id);
                    if (result.error) toast.error(result.error);
                    else toast.success("Account archived");
                  })
                }
              >
                Archive
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form ref={formRef} action={formAction} className="space-y-4 rounded-xl border p-4">
        <p className="text-sm font-medium">Add account</p>
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            name="name"
            required
            maxLength={80}
            placeholder="e.g. ECN_"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="broker">Broker (optional)</Label>
            <Input id="broker" name="broker" maxLength={80} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="currency">Currency</Label>
            <Input
              id="currency"
              name="currency"
              maxLength={3}
              defaultValue={defaultCurrency}
              className="uppercase"
            />
          </div>
        </div>
        {state.error ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add account"}
        </Button>
      </form>
    </div>
  );
}
